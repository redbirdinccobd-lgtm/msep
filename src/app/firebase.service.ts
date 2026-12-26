import { Injectable, PLATFORM_ID, inject, signal, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { initializeApp, FirebaseApp, getApps } from 'firebase/app';
import { getAuth, Auth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, Firestore, doc, getDoc, setDoc, getDocFromServer, serverTimestamp } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export type ErpRole = 'admin' | 'manager' | 'accountant' | 'supervisor' | 'worker' | 'pending';
export type UserStatus = 'active' | 'pending' | 'disabled';

export interface ErpUserProfile {
  uid: string; email: string; displayName: string; photoURL?: string; phone?: string; role: ErpRole; status: UserStatus;
}

export enum OperationType {
  CREATE = 'create', UPDATE = 'update', DELETE = 'delete', LIST = 'list', GET = 'get', WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string; operationType: OperationType; path: string | null;
  authInfo: { userId: string | undefined; email: string | null | undefined; emailVerified: boolean | undefined; isAnonymous: boolean | undefined };
}

const BOOTSTRAP_ADMIN_EMAIL = 'redbird.inc.co.bd@gmail.com';

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private readonly platformId = inject(PLATFORM_ID);
  readonly isBrowser = isPlatformBrowser(this.platformId);
  private app: FirebaseApp | null = null;
  private authInstance: Auth | null = null;
  private dbInstance: Firestore | null = null;

  readonly authReady = signal<boolean>(false);
  readonly firebaseUser = signal<User | null>(null);
  readonly profile = signal<ErpUserProfile | null>(null);
  readonly authError = signal<string | null>(null);
  readonly isSigningIn = signal<boolean>(false);
  readonly connectionStatus = signal<'idle' | 'online' | 'offline'>('idle');

  readonly isSignedIn = computed(() => !!this.firebaseUser());
  readonly currentRole = computed<ErpRole>(() => this.profile()?.role ?? 'pending');
  readonly isActive = computed(() => { const p = this.profile(); return !!p && (p.role === 'admin' || p.status === 'active'); });
  readonly isAdmin = computed(() => this.profile()?.role === 'admin');
  readonly isStaff = computed(() => { const p = this.profile(); if (!p) return false; if (p.role === 'admin') return true; return p.status === 'active' && ['manager', 'accountant', 'supervisor'].includes(p.role); });
  readonly canManageProjects = computed(() => this.isAdmin() || (this.isActive() && ['manager', 'supervisor'].includes(this.currentRole())));
  readonly canManageFinance = computed(() => this.isAdmin() || (this.isActive() && ['accountant'].includes(this.currentRole())));
  readonly canViewFinance = computed(() => this.isAdmin() || (this.isActive() && ['manager', 'accountant'].includes(this.currentRole())));
  readonly canManageInventory = computed(() => this.isAdmin() || (this.isActive() && ['manager', 'supervisor'].includes(this.currentRole())));
  readonly canManageHR = computed(() => this.isAdmin() || (this.isActive() && ['manager'].includes(this.currentRole())));
  readonly canManageQuotations = computed(() => this.isAdmin() || (this.isActive() && ['manager', 'accountant'].includes(this.currentRole())));

  constructor() {
    if (this.isBrowser) { this.initialize(); } else { this.authReady.set(true); }
  }

  get db(): Firestore | null { return this.dbInstance; }
  get auth(): Auth | null { return this.authInstance; }

  private initialize() {
    try {
      this.app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      this.authInstance = getAuth(this.app);
      this.dbInstance = firebaseConfig.firestoreDatabaseId
        ? getFirestore(this.app, firebaseConfig.firestoreDatabaseId)
        : getFirestore(this.app);
      this.testConnection();
      onAuthStateChanged(this.authInstance, async (user) => {
        this.firebaseUser.set(user);
        if (user) { await this.syncUserProfile(user); } else { this.profile.set(null); }
        this.authReady.set(true);
      });
    } catch (err) {
      console.error('Firebase initialization failed:', err);
      this.connectionStatus.set('offline');
      this.authReady.set(true);
    }
  }

  private async testConnection() {
    if (!this.dbInstance) return;
    try {
      await getDocFromServer(doc(this.dbInstance, 'publicDocVerify', '__ping__'));
      this.connectionStatus.set('online');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.connectionStatus.set(msg.toLowerCase().includes('offline') || msg.toLowerCase().includes('unavailable') ? 'offline' : 'online');
    }
  }

  private async syncUserProfile(user: User) {
    if (!this.dbInstance) return;
    const isBootstrapAdmin = !!user.emailVerified && (user.email ?? '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
    const userRef = doc(this.dbInstance, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data();
        const role: ErpRole = isBootstrapAdmin ? 'admin' : ((data['role'] as ErpRole) || 'pending');
        const status: UserStatus = isBootstrapAdmin ? 'active' : ((data['status'] as UserStatus) || 'pending');
        this.profile.set({
          uid: user.uid, email: user.email ?? '',
          displayName: (data['displayName'] as string) || user.displayName || 'User',
          photoURL: (data['photoURL'] as string) || user.photoURL || undefined,
          phone: (data['phone'] as string) || undefined, role, status,
        });
        if (isBootstrapAdmin) {
          try { await setDoc(doc(this.dbInstance, 'admins', user.uid), { uid: user.uid, email: user.email ?? BOOTSTRAP_ADMIN_EMAIL, grantedAt: serverTimestamp() }, { merge: true }); } catch { /* ignore */ }
        }
      } else {
        const newProfile: ErpUserProfile = {
          uid: user.uid, email: user.email ?? '', displayName: user.displayName || (user.email ?? 'User').split('@')[0],
          photoURL: user.photoURL || undefined, role: isBootstrapAdmin ? 'admin' : 'pending', status: isBootstrapAdmin ? 'active' : 'pending',
        };
        if (user.emailVerified) {
          await setDoc(userRef, {
            uid: newProfile.uid, email: newProfile.email, displayName: newProfile.displayName,
            ...(newProfile.photoURL ? { photoURL: newProfile.photoURL } : {}),
            role: newProfile.role, status: newProfile.status, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
          });
          if (isBootstrapAdmin) {
            await setDoc(doc(this.dbInstance, 'admins', user.uid), { uid: user.uid, email: user.email ?? BOOTSTRAP_ADMIN_EMAIL, grantedAt: serverTimestamp() });
          }
        }
        this.profile.set(newProfile);
      }
      this.authError.set(null);
    } catch (err) {
      this.handleFirestoreError(err, OperationType.GET, `users/${user.uid}`, false);
      this.profile.set({ uid: user.uid, email: user.email ?? '', displayName: user.displayName || 'User', photoURL: user.photoURL || undefined, role: isBootstrapAdmin ? 'admin' : 'pending', status: isBootstrapAdmin ? 'active' : 'pending' });
    }
  }

  async signInWithGoogle(): Promise<boolean> {
    if (!this.authInstance) return false;
    this.isSigningIn.set(true); this.authError.set(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(this.authInstance, provider);
      return true;
    } catch (err) {
      this.authError.set(err instanceof Error ? err.message : 'Google Sign-In failed');
      return false;
    } finally { this.isSigningIn.set(false); }
  }

  async getIdToken(forceRefresh = false): Promise<string | null> {
    const user = this.authInstance?.currentUser;
    if (!user) return null;
    try {
      return await user.getIdToken(forceRefresh);
    } catch {
      return null;
    }
  }

  async authHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
    const token = await this.getIdToken();
    return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
  }

  async logout(): Promise<void> { if (!this.authInstance) return; await signOut(this.authInstance); this.profile.set(null); }

  handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, rethrow = true): void {
    const user = this.authInstance?.currentUser;
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: { userId: user?.uid, email: user?.email, emailVerified: user?.emailVerified, isAnonymous: user?.isAnonymous },
      operationType, path,
    };
    console.error('Firestore Error:', JSON.stringify(errInfo));
    if (rethrow) throw new Error(JSON.stringify(errInfo));
  }

  getRoleLabel(role: ErpRole): string {
    switch (role) {
      case 'admin': return 'Administrator';
      case 'manager': return 'Project Manager';
      case 'accountant': return 'Accountant';
      case 'supervisor': return 'Site Supervisor';
      case 'worker': return 'Field Worker';
      default: return 'Pending Approval';
    }
  }
}
