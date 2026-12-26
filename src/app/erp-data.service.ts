import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { FirebaseService, OperationType, ErpRole, UserStatus } from './firebase.service';
import { PLUMBING_MASTER_CATALOG } from './plumbing-catalog';
import { addMoney, calculateExactQuoteTotals, roundMoney, sanitizeIdempotencyId, subMoney, sumMoney } from './finance-math';

export const PLUMBING_CATEGORIES = [
  'Water Supply Pipelines', 'Drainage Systems', 'Sewerage Pipelines', 'Bathroom Plumbing', 'Kitchen Plumbing',
  'Sanitary Installation', 'Water Tanks & Pumps', 'Pipe Fittings & Valves', 'Testing & Commissioning', 'Maintenance & Repair',
] as const;

export interface ProjectDailyReport { id: string; date: string; summary: string; workersPresent: number; issues?: string; authorName: string; }
export interface ProjectPlumbingTask { id: string; category: string; description: string; measurement: string; quantity: number; unit: string; unitRate: number; laborCost: number; progress: number; status: 'Pending' | 'In Progress' | 'Tested' | 'Completed'; }
export interface ProjectMaterialLine { materialId?: string; name: string; sizeSpec?: string; unit: string; quantity: number; status: 'Needed' | 'Issued' | 'Installed' | 'Returned'; }
export interface ProjectAttachment { id: string; name: string; dataUrl: string; uploadedAt: string; tag?: 'Before' | 'After' | 'General'; }

export interface ErpProject {
  id: string; name: string; code: string; ownerName: string; ownerPhone: string; address: string; location: string;
  startDate: string; endDate: string; budget: number; spentAmount: number; progressPercent: number;
  status: 'Planning' | 'Active' | 'On Hold' | 'Completed'; plumbingCategories: string[]; notes: string;
  materials: ProjectMaterialLine[]; dailyReports: ProjectDailyReport[]; plumbingTasks: ProjectPlumbingTask[];
  attachments: ProjectAttachment[]; createdBy: string;
}

export interface ErpContractor {
  id: string; name: string; company: string; phone: string; specialty: string; type: 'contractor' | 'subcontractor';
  assignedProjectId: string; assignedProjectName: string; contractAmount: number; paidAmount: number;
  status: 'Active' | 'Completed' | 'Inactive'; notes: string; createdBy: string;
}

export interface ErpWorker {
  id: string; employeeCode: string; name: string; phone: string; roleTitle: string; skills: string;
  dailyWage: number; overtimeRate: number; advanceBalance: number; pendingSalary: number;
  assignedProjectId: string; assignedProjectName: string; photoUrl: string; nid: string; joiningDate: string;
  status: 'Active' | 'Leave' | 'Inactive'; createdBy: string;
}

export interface ErpAttendance {
  id: string; date: string; workerId: string; workerName: string; projectId: string; projectName: string;
  status: 'Present' | 'Half Day' | 'Absent' | 'Leave'; overtimeHours: number; wageCalculated: number; notes: string; recordedBy: string;
}

export interface ErpSupplier { id: string; name: string; contactPerson: string; phone: string; address: string; categories: string; balanceDue: number; createdBy: string; }
export interface ErpMaterial { id: string; sku: string; name: string; category: string; sizeSpec: string; unit: string; stockQty: number; minThreshold: number; unitRate: number; supplierId: string; supplierName: string; createdBy: string; }
export interface ErpInventoryTx { id: string; materialId: string; materialName: string; txType: 'purchase' | 'issue_to_project' | 'return' | 'wastage' | 'adjustment'; quantityDelta: number; unitRate: number; projectId: string; projectName: string; supplierId: string; note: string; recordedBy: string; createdAtLabel: string; }
export interface QuotationLineItem { description: string; category: string; unit: string; quantity: number; unitRate: number; }

export interface ErpCustomer { id: string; name: string; phone: string; email: string; address: string; company: string; notes: string; createdBy: string; }
export interface ErpQuotation {
  id: string; refNo: string; revision: number; title: string; customerId?: string; customerName: string; customerPhone: string; customerAddress: string;
  projectId: string; projectName: string; items: QuotationLineItem[]; laborCharge: number; transportCharge: number;
  additionalExpense: number; discount: number; vatPercent: number; grandTotal: number; advanceAmount: number;
  paymentTerms: string; validUntil: string; status: 'Draft' | 'Sent' | 'Approved' | 'Rejected' | 'Revised'; stockDeducted?: boolean; notes: string; createdBy: string;
}

export type FinanceEntryType = 'income' | 'expense' | 'customer_payment' | 'contractor_payment' | 'worker_payroll' | 'worker_advance';
export interface ErpFinanceEntry { id: string; refNo: string; entryType: FinanceEntryType; category: string; amount: number; date: string; projectId: string; projectName: string; partyName: string; paymentMethod: 'Cash' | 'Bank' | 'bKash' | 'Nagad' | 'Check'; description: string; createdBy: string; }
export type OfficialDocType = 'Quotation' | 'Invoice' | 'Payment Receipt' | 'Work Order' | 'Worker Attendance Report' | 'Material Purchase Order' | 'Project Report' | 'Completion Certificate';
export type OfficialDocStatus = 'Issued' | 'Approved' | 'Paid' | 'Draft' | 'Revoked';
export interface ErpOfficialDocument { id: string; refNo: string; docType: OfficialDocType; title: string; partyName: string; projectName: string; amount: number; status: OfficialDocStatus; issuedAt: string; checksum: string; issuedBy: string; }
export interface ErpPublicVerifyRecord { refNo: string; docType: string; company: string; issuedAt: string; status: OfficialDocStatus; checksum: string; }
export interface ErpServiceRequest { id: string; trackingNumber: string; customerName: string; mobileNumber: string; address: string; requestType: 'quote' | 'issue'; serviceCategory: string; urgency: 'normal' | 'urgent' | 'emergency'; expectedDate: string; description: string; status: 'Pending' | 'Contacted' | 'In Progress' | 'Resolved' | 'Cancelled'; assignedEmployeeName: string; }
export interface ErpPublicRequestStatus { trackingNumber: string; requestType: 'quote' | 'issue'; serviceCategory: string; urgency: 'normal' | 'urgent' | 'emergency'; status: ErpServiceRequest['status']; assignedTechnician: string; updatedDate: string; }
export interface ErpAuditLog { id: string; actorUid: string; actorEmail: string; actorRole: string; action: string; module: string; targetId: string; summary: string; createdAtLabel: string; }
export interface ErpManagedUser { uid: string; email: string; displayName: string; photoURL?: string; phone?: string; role: ErpRole; status: UserStatus; }
export interface ErpCompanySettings { companyName: string; tagline: string; phone: string; email: string; address: string; defaultVatPercent: number; quotationValidityDays: number; }

export interface PurchaseOrderLine {
  materialId: string;
  materialName: string;
  sku: string;
  unit: string;
  orderedQty: number;
  receivedQty: number;
  unitRate: number;
}
export interface GrnEntry {
  grnNo: string;
  date: string;
  receivedBy: string;
  totalValue: number;
  note: string;
}
export interface ErpPurchaseOrder {
  id: string;
  poNo: string;
  supplierId: string;
  supplierName: string;
  projectId: string;
  projectName: string;
  items: PurchaseOrderLine[];
  grnHistory: GrnEntry[];
  totalAmount: number;
  receivedAmount: number;
  status: 'Draft' | 'Ordered' | 'Partially Received' | 'Received' | 'Cancelled';
  notes: string;
  createdBy: string;
}
export interface ErpLeaveRequest {
  id: string;
  workerUid: string;
  workerId: string;
  workerName: string;
  dateFrom: string;
  dateTo: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy: string;
  reviewNote: string;
}
export interface ErpAiApproval {
  id: string;
  kind: 'stock_deduction' | 'payment_draft' | 'purchase_order' | 'quotation_draft';
  title: string;
  summary: string;
  payloadJson: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedBy: string;
  requestedByName: string;
  reviewedBy: string;
  reviewNote: string;
  createdAtLabel: string;
}

export const DEFAULT_SETTINGS: ErpCompanySettings = {
  companyName: 'SOHEL ENTERPRISE', tagline: 'Reliable Plumbing, Built to Last · মেসার্স সোহেল এন্টারপ্রাইজ',
  phone: '+880 1721-645608', email: 'connect.info@gmail.com',
  address: 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ', defaultVatPercent: 5, quotationValidityDays: 15,
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export function computeDocChecksum(refNo: string, docType: string, issuedAt: string): string {
  const raw = `SE|${refNo}|${docType}|${issuedAt}`;
  let h1 = 0xdeadbeef ^ raw.length, h2 = 0x41c6ce57 ^ raw.length;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`.toUpperCase();
}

export function calculateQuotationTotals(q: { items: QuotationLineItem[]; laborCharge: number; transportCharge: number; additionalExpense: number; discount: number; vatPercent: number; advanceAmount: number; }) {
  return calculateExactQuoteTotals(q);
}

@Injectable({ providedIn: 'root' })
export class ErpDataService {
  private readonly fb = inject(FirebaseService);
  readonly loading = signal(false);
  readonly lastSyncAt = signal<string | null>(null);
  readonly projects = signal<ErpProject[]>([]);
  readonly contractors = signal<ErpContractor[]>([]);
  readonly customers = signal<ErpCustomer[]>([]);
  readonly workers = signal<ErpWorker[]>([]);
  readonly attendance = signal<ErpAttendance[]>([]);
  readonly suppliers = signal<ErpSupplier[]>([]);
  readonly materials = signal<ErpMaterial[]>([]);
  readonly inventoryTransactions = signal<ErpInventoryTx[]>([]);
  readonly quotations = signal<ErpQuotation[]>([]);
  readonly financeEntries = signal<ErpFinanceEntry[]>([]);
  readonly documents = signal<ErpOfficialDocument[]>([]);
  readonly serviceRequests = signal<ErpServiceRequest[]>([]);
  readonly auditLogs = signal<ErpAuditLog[]>([]);
  readonly managedUsers = signal<ErpManagedUser[]>([]);
  readonly purchaseOrders = signal<ErpPurchaseOrder[]>([]);
  readonly leaveRequests = signal<ErpLeaveRequest[]>([]);
  readonly aiApprovals = signal<ErpAiApproval[]>([]);
  readonly settings = signal<ErpCompanySettings>({ ...DEFAULT_SETTINGS });

  readonly pendingLeavesCount = computed(() => this.leaveRequests().filter((l) => l.status === 'Pending').length);
  readonly pendingAiApprovalsCount = computed(() => this.aiApprovals().filter((a) => a.status === 'Pending').length);
  readonly openPoCount = computed(() => this.purchaseOrders().filter((p) => p.status === 'Draft' || p.status === 'Ordered' || p.status === 'Partially Received').length);
  readonly activeProjectsCount = computed(() => this.projects().filter((p) => p.status === 'Active').length);
  readonly completedProjectsCount = computed(() => this.projects().filter((p) => p.status === 'Completed').length);
  readonly lowStockMaterials = computed(() => this.materials().filter((m) => m.stockQty <= m.minThreshold));
  readonly outOfStockMaterials = computed(() => this.materials().filter((m) => m.stockQty <= 0));
  readonly totalStockValuation = computed(() => sumMoney(this.materials().map((m) => m.stockQty * m.unitRate)));
  readonly totalIncome = computed(() => sumMoney(this.financeEntries().filter((e) => e.entryType === 'income' || e.entryType === 'customer_payment').map((e) => e.amount)));
  readonly totalExpenses = computed(() => sumMoney(this.financeEntries().filter((e) => e.entryType !== 'income' && e.entryType !== 'customer_payment').map((e) => e.amount)));
  readonly netCashflow = computed(() => subMoney(this.totalIncome(), this.totalExpenses()));
  readonly totalReceivables = computed(() => sumMoney(this.quotations().filter((q) => q.status === 'Approved' || q.status === 'Sent').map((q) => Math.max(0, subMoney(q.grandTotal, q.advanceAmount)))));
  readonly totalSupplierPayables = computed(() => sumMoney(this.suppliers().map((s) => Math.max(0, Number(s.balanceDue) || 0))));
  readonly totalPendingPayroll = computed(() => sumMoney(this.workers().map((w) => Math.max(0, subMoney(w.pendingSalary, w.advanceBalance)))));
  readonly pendingRequestsCount = computed(() => this.serviceRequests().filter((r) => r.status === 'Pending').length);
  readonly draftQuotationsCount = computed(() => this.quotations().filter((q) => q.status === 'Draft' || q.status === 'Sent').length);

  readonly adminLang = signal<'bn' | 'en'>(this.readSavedLang());
  readonly isBn = computed(() => this.adminLang() === 'bn');

  private readSavedLang(): 'bn' | 'en' {
    try {
      if (typeof localStorage !== 'undefined') {
        const v = localStorage.getItem('se_admin_lang');
        if (v === 'bn' || v === 'en') return v;
      }
    } catch { /* ignore storage restrictions */ }
    return 'bn';
  }

  setAdminLang(lang: 'bn' | 'en') {
    this.adminLang.set(lang);
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('se_admin_lang', lang);
    } catch { /* ignore */ }
  }

  constructor() {
    effect(() => {
      if (this.fb.authReady() && this.fb.isSignedIn() && this.fb.isActive()) this.refreshAll();
      else if (this.fb.authReady() && !this.fb.isSignedIn()) {
        this.projects.set([]); this.contractors.set([]); this.customers.set([]); this.workers.set([]); this.attendance.set([]);
        this.suppliers.set([]); this.materials.set([]); this.inventoryTransactions.set([]);
        this.quotations.set([]); this.financeEntries.set([]); this.documents.set([]);
        this.serviceRequests.set([]); this.auditLogs.set([]); this.managedUsers.set([]);
        this.purchaseOrders.set([]); this.leaveRequests.set([]); this.aiApprovals.set([]);
      }
    });
  }

  private fmt(ts: unknown): string {
    if (!ts) return '';
    if (typeof ts === 'string') return ts;
    if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
      return (ts as { toDate: () => Date }).toDate().toISOString().slice(0, 16).replace('T', ' ');
    }
    return '';
  }

  async refreshAll(): Promise<void> {
    const db = this.fb.db;
    if (!db || !this.fb.isActive()) return;
    this.loading.set(true);
    const role = this.fb.currentRole(), isAdmin = this.fb.isAdmin();
    const safeList = async <T>(path: string, limitCount = 150): Promise<T[]> => {
      try {
        const snap = await getDocs(query(collection(db, path), limit(limitCount)));
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T);
      } catch (err) {
        this.fb.handleFirestoreError(err, OperationType.LIST, path, false);
        return [];
      }
    };
    try {
      const tasks: Promise<void>[] = [
        safeList<ErpProject>('projects').then((r) => this.projects.set(r)),
        safeList<ErpMaterial>('materials', 250).then((r) => this.materials.set(r)),
      ];
      if (this.fb.isStaff()) {
        tasks.push(
          safeList<ErpContractor>('contractors').then((r) => this.contractors.set(r)),
          safeList<ErpCustomer>('customers', 250).then((r) => this.customers.set(r)),
          safeList<ErpWorker>('workers').then((r) => this.workers.set(r)),
          safeList<ErpAttendance>('attendance', 300).then((r) => this.attendance.set(r)),
          safeList<ErpSupplier>('suppliers').then((r) => this.suppliers.set(r)),
          safeList<Record<string, unknown>>('inventoryTransactions', 200).then((rows) => this.inventoryTransactions.set(rows.map((r) => ({
            id: String(r['id'] || ''), materialId: String(r['materialId'] || ''), materialName: String(r['materialName'] || ''),
            txType: (r['txType'] as ErpInventoryTx['txType']) || 'adjustment', quantityDelta: Number(r['quantityDelta'] || 0),
            unitRate: Number(r['unitRate'] || 0), projectId: String(r['projectId'] || ''), projectName: String(r['projectName'] || ''),
            supplierId: String(r['supplierId'] || ''), note: String(r['note'] || ''), recordedBy: String(r['recordedBy'] || ''), createdAtLabel: this.fmt(r['createdAt']),
          })))),
          safeList<ErpQuotation>('quotations').then((r) => this.quotations.set(r)),
          safeList<ErpOfficialDocument>('documents').then((r) => this.documents.set(r)),
          safeList<ErpPurchaseOrder>('purchaseOrders', 150).then((r) => this.purchaseOrders.set(r)),
          safeList<ErpLeaveRequest>('leaveRequests', 150).then((r) => this.leaveRequests.set(r)),
        );
      } else if (role === 'worker') {
        const uid = this.fb.profile()?.uid;
        if (uid) {
          tasks.push(
            safeList<ErpLeaveRequest>('leaveRequests', 100).then((rows) =>
              this.leaveRequests.set(rows.filter((l) => l.workerUid === uid)),
            ),
          );
        }
      }
      if (isAdmin || role === 'manager') {
        tasks.push(
          safeList<Record<string, unknown>>('aiApprovals', 100).then((rows) =>
            this.aiApprovals.set(rows.map((r) => ({
              id: String(r['id'] || ''),
              kind: (r['kind'] as ErpAiApproval['kind']) || 'quotation_draft',
              title: String(r['title'] || ''),
              summary: String(r['summary'] || ''),
              payloadJson: String(r['payloadJson'] || '{}'),
              status: (r['status'] as ErpAiApproval['status']) || 'Pending',
              requestedBy: String(r['requestedBy'] || ''),
              requestedByName: String(r['requestedByName'] || ''),
              reviewedBy: String(r['reviewedBy'] || ''),
              reviewNote: String(r['reviewNote'] || ''),
              createdAtLabel: this.fmt(r['createdAt']),
            }))),
          ),
        );
      }
      if (isAdmin || role === 'manager' || role === 'supervisor') tasks.push(safeList<ErpServiceRequest>('serviceRequests').then((r) => this.serviceRequests.set(r)));
      if (isAdmin || role === 'manager' || role === 'accountant') tasks.push(safeList<ErpFinanceEntry>('financeEntries', 300).then((r) => this.financeEntries.set(r)));
      if (isAdmin || role === 'manager') {
        tasks.push(
          (async () => {
            try {
              const snap = await getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100)));
              this.auditLogs.set(snap.docs.map((d) => {
                const r = d.data();
                return { id: d.id, actorUid: String(r['actorUid'] || ''), actorEmail: String(r['actorEmail'] || ''), actorRole: String(r['actorRole'] || ''), action: String(r['action'] || ''), module: String(r['module'] || ''), targetId: String(r['targetId'] || ''), summary: String(r['summary'] || ''), createdAtLabel: this.fmt(r['createdAt']) };
              }));
            } catch { this.auditLogs.set([]); }
          })(),
          (async () => {
            try {
              const snap = await getDocs(query(collection(db, 'users'), limit(100)));
              this.managedUsers.set(snap.docs.map((d) => {
                const r = d.data();
                return { uid: d.id, email: String(r['email'] || ''), displayName: String(r['displayName'] || ''), photoURL: r['photoURL'] ? String(r['photoURL']) : undefined, phone: r['phone'] ? String(r['phone']) : undefined, role: (r['role'] as ErpRole) || 'pending', status: (r['status'] as UserStatus) || 'pending' };
              }));
            } catch { this.managedUsers.set([]); }
          })(),
        );
      }
      tasks.push((async () => {
        try {
          const snap = await getDoc(doc(db, 'settings', 'company'));
          if (snap.exists()) {
            const d = snap.data();
            this.settings.set({
              companyName: String(d['companyName'] || DEFAULT_SETTINGS.companyName), tagline: String(d['tagline'] || DEFAULT_SETTINGS.tagline),
              phone: String(d['phone'] || DEFAULT_SETTINGS.phone), email: String(d['email'] || DEFAULT_SETTINGS.email),
              address: String(d['address'] || DEFAULT_SETTINGS.address), defaultVatPercent: Number(d['defaultVatPercent'] ?? 5),
              quotationValidityDays: Number(d['quotationValidityDays'] ?? 15),
            });
          }
        } catch { /* defaults */ }
      })());
      await Promise.all(tasks);
      this.lastSyncAt.set(new Date().toLocaleTimeString());
    } finally { this.loading.set(false); }
  }

  private async writeAudit(action: string, module: string, targetId: string, summary: string) {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) return;
    try {
      await setDoc(doc(db, 'auditLogs', makeId('AUD')), { actorUid: p.uid, actorEmail: p.email, actorRole: p.role, action: action.slice(0, 80), module: module.slice(0, 80), targetId: targetId.slice(0, 128), summary: summary.slice(0, 500), createdAt: serverTimestamp() });
    } catch { /* non-blocking */ }
  }

  async submitPublicServiceRequest(input: { customerName: string; mobileNumber: string; address: string; requestType: 'quote' | 'issue'; serviceCategory: string; urgency: 'normal' | 'urgent' | 'emergency'; description: string; }): Promise<string> {
    const db = this.fb.db;
    if (!db) throw new Error('Database unavailable');
    const id = makeId('SR'), trackingNumber = `SE-${Date.now().toString().slice(-6)}`;
    const updatedDate = new Date().toISOString().slice(0, 10);
    const batch = writeBatch(db);
    batch.set(doc(db, 'serviceRequests', id), {
      trackingNumber,
      customerName: input.customerName.trim().slice(0, 120),
      mobileNumber: input.mobileNumber.trim().slice(0, 24),
      address: (input.address.trim() || 'Faridpur / Bangladesh').slice(0, 300),
      requestType: input.requestType,
      serviceCategory: input.serviceCategory.slice(0, 100),
      urgency: input.urgency,
      description: input.description.trim().slice(0, 1500),
      status: 'Pending',
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'publicRequestStatus', trackingNumber), {
      trackingNumber,
      requestType: input.requestType,
      serviceCategory: input.serviceCategory.slice(0, 100),
      urgency: input.urgency,
      status: 'Pending',
      assignedTechnician: '',
      updatedDate,
    });
    await batch.commit();
    return trackingNumber;
  }

  async updateServiceRequest(
    id: string,
    status: ErpServiceRequest['status'],
    assignedEmployeeName: string,
    meta?: { trackingNumber: string; requestType: 'quote' | 'issue'; serviceCategory: string; urgency: 'normal' | 'urgent' | 'emergency' },
  ) {
    const db = this.fb.db;
    if (!db) return;
    const cleanTech = assignedEmployeeName.slice(0, 120);
    const batch = writeBatch(db);
    batch.update(doc(db, 'serviceRequests', id), { status, assignedEmployeeName: cleanTech });
    if (meta?.trackingNumber) {
      batch.set(doc(db, 'publicRequestStatus', meta.trackingNumber), {
        trackingNumber: meta.trackingNumber,
        requestType: meta.requestType || 'quote',
        serviceCategory: (meta.serviceCategory || 'Plumbing').slice(0, 100),
        urgency: meta.urgency || 'normal',
        status,
        assignedTechnician: cleanTech,
        updatedDate: new Date().toISOString().slice(0, 10),
      });
    }
    await batch.commit();
    await this.writeAudit('UPDATE', 'serviceRequests', id, `Status -> ${status}`);
    await this.refreshAll();
  }

  async lookupPublicRequestStatus(trackingNumber: string): Promise<ErpPublicRequestStatus | null> {
    const db = this.fb.db;
    if (!db) return null;
    const safeId = trackingNumber.trim().toUpperCase().replace(/[^A-Z0-9._-]/g, '');
    if (!safeId) return null;
    try {
      const snap = await getDoc(doc(db, 'publicRequestStatus', safeId));
      if (!snap.exists()) return null;
      const d = snap.data();
      return {
        trackingNumber: String(d['trackingNumber'] || safeId),
        requestType: (d['requestType'] as 'quote' | 'issue') || 'quote',
        serviceCategory: String(d['serviceCategory'] || ''),
        urgency: (d['urgency'] as 'normal' | 'urgent' | 'emergency') || 'normal',
        status: (d['status'] as ErpServiceRequest['status']) || 'Pending',
        assignedTechnician: String(d['assignedTechnician'] || ''),
        updatedDate: String(d['updatedDate'] || ''),
      };
    } catch {
      return null;
    }
  }

  async saveCustomer(c: Omit<ErpCustomer, 'id' | 'createdBy'> & { id?: string }): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = c.id || makeId('CUS');
    const payload = {
      name: c.name.trim().slice(0, 140),
      phone: c.phone.trim().slice(0, 32),
      email: (c.email || '').trim().slice(0, 160),
      address: (c.address.trim() || 'ফরিদপুর, বাংলাদেশ').slice(0, 300),
      company: (c.company || '').trim().slice(0, 140),
      notes: (c.notes || '').trim().slice(0, 1000),
    };
    try {
      if (c.id) await updateDoc(doc(db, 'customers', id), { ...payload, updatedAt: serverTimestamp() });
      else await setDoc(doc(db, 'customers', id), { ...payload, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } catch (err) {
      this.fb.handleFirestoreError(err, c.id ? OperationType.UPDATE : OperationType.CREATE, `customers/${id}`);
    }
    await this.writeAudit(c.id ? 'UPDATE' : 'CREATE', 'customers', id, payload.name);
    await this.refreshAll();
    return id;
  }

  async deleteCustomer(id: string) {
    if (!this.fb.db) return;
    try { await deleteDoc(doc(this.fb.db, 'customers', id)); }
    catch (err) { this.fb.handleFirestoreError(err, OperationType.DELETE, `customers/${id}`); }
    await this.writeAudit('DELETE', 'customers', id, id);
    await this.refreshAll();
  }

  async saveProject(proj: Omit<ErpProject, 'id' | 'createdBy'> & { id?: string }): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = proj.id || makeId('PRJ');
    const payload = {
      name: proj.name.trim().slice(0, 160), code: (proj.code || id).slice(0, 40), ownerName: (proj.ownerName || '').slice(0, 140), ownerPhone: (proj.ownerPhone || '').slice(0, 32),
      address: (proj.address || '').slice(0, 300), location: proj.location.trim().slice(0, 240), startDate: (proj.startDate || '').slice(0, 32), endDate: (proj.endDate || '').slice(0, 32),
      budget: Math.max(0, Number(proj.budget) || 0), spentAmount: Math.max(0, Number(proj.spentAmount) || 0), progressPercent: Math.min(100, Math.max(0, Number(proj.progressPercent) || 0)),
      status: proj.status, plumbingCategories: (proj.plumbingCategories || []).slice(0, 20), notes: (proj.notes || '').slice(0, 2000),
      materials: (proj.materials || []).slice(0, 200), dailyReports: (proj.dailyReports || []).slice(0, 200), plumbingTasks: (proj.plumbingTasks || []).slice(0, 200), attachments: (proj.attachments || []).slice(0, 50),
    };
    if (proj.id) await updateDoc(doc(db, 'projects', id), { ...payload, updatedAt: serverTimestamp() });
    else await setDoc(doc(db, 'projects', id), { ...payload, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    await this.writeAudit(proj.id ? 'UPDATE' : 'CREATE', 'projects', id, payload.name); await this.refreshAll(); return id;
  }

  async deleteProject(id: string) { if (!this.fb.db) return; await deleteDoc(doc(this.fb.db, 'projects', id)); await this.writeAudit('DELETE', 'projects', id, id); await this.refreshAll(); }

  async saveContractor(c: Omit<ErpContractor, 'id' | 'createdBy'> & { id?: string }): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = c.id || makeId('CTR');
    const payload = { name: c.name.trim().slice(0, 140), company: (c.company || '').slice(0, 140), phone: c.phone.trim().slice(0, 32), specialty: c.specialty.trim().slice(0, 120), type: c.type, assignedProjectId: c.assignedProjectId || '', assignedProjectName: c.assignedProjectName || '', contractAmount: Math.max(0, Number(c.contractAmount) || 0), paidAmount: Math.max(0, Number(c.paidAmount) || 0), status: c.status, notes: (c.notes || '').slice(0, 1000) };
    if (c.id) await updateDoc(doc(db, 'contractors', id), { ...payload, updatedAt: serverTimestamp() });
    else await setDoc(doc(db, 'contractors', id), { ...payload, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    await this.writeAudit(c.id ? 'UPDATE' : 'CREATE', 'contractors', id, payload.name); await this.refreshAll(); return id;
  }

  async deleteContractor(id: string) { if (!this.fb.db) return; await deleteDoc(doc(this.fb.db, 'contractors', id)); await this.writeAudit('DELETE', 'contractors', id, id); await this.refreshAll(); }

  async saveWorker(w: Omit<ErpWorker, 'id' | 'createdBy'> & { id?: string }): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = w.id || makeId('WRK');
    const payload = { employeeCode: (w.employeeCode || `SE-W-${Date.now().toString().slice(-4)}`).slice(0, 40), name: w.name.trim().slice(0, 140), phone: w.phone.trim().slice(0, 32), roleTitle: w.roleTitle.trim().slice(0, 100), skills: (w.skills || '').slice(0, 300), dailyWage: Math.max(0, Number(w.dailyWage) || 0), overtimeRate: Math.max(0, Number(w.overtimeRate) || 0), advanceBalance: Math.max(0, Number(w.advanceBalance) || 0), pendingSalary: Math.max(0, Number(w.pendingSalary) || 0), assignedProjectId: w.assignedProjectId || '', assignedProjectName: w.assignedProjectName || '', photoUrl: (w.photoUrl || '').slice(0, 100000), nid: (w.nid || '').slice(0, 40), joiningDate: (w.joiningDate || '').slice(0, 32), status: w.status };
    if (w.id) await updateDoc(doc(db, 'workers', id), { ...payload, updatedAt: serverTimestamp() });
    else await setDoc(doc(db, 'workers', id), { ...payload, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    await this.writeAudit(w.id ? 'UPDATE' : 'CREATE', 'workers', id, payload.name); await this.refreshAll(); return id;
  }

  async deleteWorker(id: string) { if (!this.fb.db) return; await deleteDoc(doc(this.fb.db, 'workers', id)); await this.writeAudit('DELETE', 'workers', id, id); await this.refreshAll(); }

  async markAttendance(entry: Omit<ErpAttendance, 'id' | 'recordedBy'>): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = `ATT-${entry.date.replace(/[^0-9-]/g, '')}-${entry.workerId}`.slice(0, 120);
    const payload = { date: entry.date.slice(0, 20), workerId: entry.workerId, workerName: entry.workerName.slice(0, 140), projectId: entry.projectId, projectName: (entry.projectName || '').slice(0, 160), status: entry.status, overtimeHours: Math.min(24, Math.max(0, Number(entry.overtimeHours) || 0)), wageCalculated: Math.max(0, Number(entry.wageCalculated) || 0), notes: (entry.notes || '').slice(0, 400) };
    if (this.attendance().some((a) => a.id === id)) await updateDoc(doc(db, 'attendance', id), { ...payload, updatedAt: serverTimestamp() });
    else await setDoc(doc(db, 'attendance', id), { ...payload, recordedBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    await this.writeAudit('ATTENDANCE', 'attendance', id, `${payload.workerName} (${payload.status})`); await this.refreshAll(); return id;
  }

  async markAllWorkersPresent(date: string, defaultProjectId?: string): Promise<number> {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    const safeDate = date.slice(0, 20);
    const existingIds = new Set(this.attendance().filter((a) => a.date === safeDate).map((a) => a.workerId));
    const targets = this.workers().filter((w) => w.status === 'Active' && !existingIds.has(w.id));
    if (targets.length === 0) return 0;
    const defaultProjName = defaultProjectId ? (this.projects().find((pr) => pr.id === defaultProjectId)?.name || '') : '';
    const batch = writeBatch(db);
    for (const w of targets.slice(0, 200)) {
      const attId = `ATT-${safeDate.replace(/[^0-9-]/g, '')}-${w.id}`.slice(0, 120);
      const projId = defaultProjectId || w.assignedProjectId || '';
      const projName = (defaultProjectId ? defaultProjName : w.assignedProjectName || '').slice(0, 160);
      batch.set(doc(db, 'attendance', attId), {
        date: safeDate,
        workerId: w.id,
        workerName: w.name.slice(0, 140),
        projectId: projId,
        projectName: projName,
        status: 'Present',
        overtimeHours: 0,
        wageCalculated: Math.max(0, Number(w.dailyWage) || 0),
        notes: 'Bulk mark present',
        recordedBy: p.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'auditLogs', makeId('AUD')), {
      actorUid: p.uid, actorEmail: p.email, actorRole: p.role,
      action: 'ATTENDANCE_BULK', module: 'attendance', targetId: safeDate,
      summary: `Marked ${targets.length} active workers Present for ${safeDate}`,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.WRITE, 'attendance');
    }
    await this.refreshAll();
    return targets.length;
  }

  async issueWorkerAdvance(input: {
    worker: ErpWorker;
    amount: number;
    date: string;
    paymentMethod: ErpFinanceEntry['paymentMethod'];
    note?: string;
  }): Promise<string> {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    const amount = Math.max(0, Number(input.amount) || 0);
    if (amount <= 0) throw new Error('Advance amount must be > 0');
    const finId = makeId('FIN');
    const refNo = `SE-ADV-${Date.now().toString().slice(-6)}`;
    const nextAdvance = Math.max(0, (Number(input.worker.advanceBalance) || 0) + amount);
    const batch = writeBatch(db);
    batch.set(doc(db, 'financeEntries', finId), {
      refNo,
      entryType: 'worker_advance',
      category: 'Worker Advance',
      amount,
      date: input.date.slice(0, 32),
      projectId: input.worker.assignedProjectId || '',
      projectName: (input.worker.assignedProjectName || '').slice(0, 160),
      partyName: input.worker.name.slice(0, 160),
      paymentMethod: input.paymentMethod,
      description: (input.note || `Advance issued to ${input.worker.name} (${input.worker.employeeCode})`).slice(0, 1000),
      createdBy: p.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'workers', input.worker.id), {
      advanceBalance: nextAdvance,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'auditLogs', makeId('AUD')), {
      actorUid: p.uid, actorEmail: p.email, actorRole: p.role,
      action: 'WORKER_ADVANCE', module: 'workers', targetId: input.worker.id,
      summary: `Advance ৳${amount} to ${input.worker.name} (${refNo})`,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.WRITE, `workers/${input.worker.id}`);
    }
    await this.refreshAll();
    return refNo;
  }

  async payWorkerMonthlySalary(input: {
    worker: ErpWorker;
    month: string;
    grossEarned: number;
    advanceDeduct: number;
    paymentMethod: ErpFinanceEntry['paymentMethod'];
    date: string;
    note?: string;
  }): Promise<{ refNo: string; netPaid: number; nextAdvance: number }> {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    const gross = Math.max(0, Math.round(Number(input.grossEarned) || 0));
    const currentAdv = Math.max(0, Number(input.worker.advanceBalance) || 0);
    const deduct = Math.min(currentAdv, gross, Math.max(0, Math.round(Number(input.advanceDeduct) || 0)));
    const netPaid = Math.max(0, gross - deduct);
    const nextAdvance = Math.max(0, currentAdv - deduct);
    const nextPending = Math.max(0, (Number(input.worker.pendingSalary) || 0) - gross);
    const finId = makeId('FIN');
    const refNo = `SE-PAY-${input.month.replace(/[^0-9]/g, '')}-${Date.now().toString().slice(-4)}`;
    const desc = (input.note?.trim() || `Payroll ${input.month}: ${input.worker.name} | Gross ৳${gross}, Advance Deducted ৳${deduct}, Net Paid ৳${netPaid}`).slice(0, 1000);

    const batch = writeBatch(db);
    if (netPaid > 0) {
      batch.set(doc(db, 'financeEntries', finId), {
        refNo,
        entryType: 'worker_payroll',
        category: `Monthly Payroll (${input.month})`,
        amount: netPaid,
        date: input.date.slice(0, 32),
        projectId: input.worker.assignedProjectId || '',
        projectName: (input.worker.assignedProjectName || '').slice(0, 160),
        partyName: input.worker.name.slice(0, 160),
        paymentMethod: input.paymentMethod,
        description: desc,
        createdBy: p.uid,
        createdAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'workers', input.worker.id), {
      advanceBalance: nextAdvance,
      pendingSalary: nextPending,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'auditLogs', makeId('AUD')), {
      actorUid: p.uid, actorEmail: p.email, actorRole: p.role,
      action: 'PAYROLL_PAID', module: 'attendance', targetId: input.worker.id,
      summary: `${input.worker.name} (${input.month}): Gross ৳${gross}, Deduct ৳${deduct}, Net ৳${netPaid}`,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.WRITE, `financeEntries/${finId}`);
    }
    await this.refreshAll();
    return { refNo, netPaid, nextAdvance };
  }

  async recordQuotationPaymentAndReceipt(input: {
    quotation: ErpQuotation;
    amount: number;
    paymentMethod: ErpFinanceEntry['paymentMethod'];
    date: string;
    note?: string;
  }): Promise<{ receipt: ErpOfficialDocument; newAdvance: number; newBalance: number; finRefNo: string }> {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    const amount = Math.max(0, Math.round(Number(input.amount) || 0));
    if (amount <= 0) throw new Error('Payment amount must be > 0');
    const q = input.quotation;
    const prevAdvance = Math.max(0, Number(q.advanceAmount) || 0);
    const newAdvance = Math.min(Math.max(q.grandTotal, prevAdvance + amount), prevAdvance + amount);
    const newBalance = Math.max(0, q.grandTotal - newAdvance);
    const issuedAt = input.date.slice(0, 10);
    const finId = makeId('FIN');
    const finRefNo = `SE-RCP-${Date.now().toString().slice(-6)}`;
    const safeRef = finRefNo.slice(0, 60);
    const docStatus: OfficialDocStatus = newBalance <= 0 ? 'Paid' : 'Approved';
    const checksum = computeDocChecksum(safeRef, 'Payment Receipt', issuedAt);
    const title = `Payment Receipt for ${q.title} (${q.refNo})`.slice(0, 200);

    const batch = writeBatch(db);
    batch.set(doc(db, 'financeEntries', finId), {
      refNo: finRefNo,
      entryType: 'customer_payment',
      category: 'Quotation Payment',
      amount,
      date: issuedAt,
      projectId: q.projectId || '',
      projectName: (q.projectName || '').slice(0, 160),
      partyName: q.customerName.slice(0, 160),
      paymentMethod: input.paymentMethod,
      description: (input.note?.trim() || `Payment against ${q.refNo} (${input.paymentMethod})`).slice(0, 1000),
      createdBy: p.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'quotations', q.id), {
      advanceAmount: newAdvance,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'documents', safeRef), {
      refNo: safeRef,
      docType: 'Payment Receipt',
      title,
      partyName: q.customerName.slice(0, 160),
      projectName: (q.projectName || '').slice(0, 160),
      amount,
      status: docStatus,
      issuedAt,
      checksum,
      issuedBy: p.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'publicDocVerify', safeRef), {
      refNo: safeRef,
      docType: 'Payment Receipt',
      company: 'SOHEL ENTERPRISE',
      issuedAt,
      status: docStatus,
      checksum,
    });
    batch.set(doc(db, 'auditLogs', makeId('AUD')), {
      actorUid: p.uid, actorEmail: p.email, actorRole: p.role,
      action: 'QUO_PAYMENT_RECEIPT', module: 'quotations', targetId: q.id,
      summary: `Received ৳${amount} (${input.paymentMethod}) for ${q.refNo}, Receipt ${safeRef}`,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.WRITE, `quotations/${q.id}`);
    }
    await this.refreshAll();
    const receipt: ErpOfficialDocument = {
      id: safeRef, refNo: safeRef, docType: 'Payment Receipt', title,
      partyName: q.customerName, projectName: q.projectName || '', amount,
      status: docStatus, issuedAt, checksum, issuedBy: p.uid,
    };
    return { receipt, newAdvance, newBalance, finRefNo };
  }

  async saveSupplier(s: Omit<ErpSupplier, 'id' | 'createdBy'> & { id?: string }): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = s.id || makeId('SUP');
    const payload = { name: s.name.trim().slice(0, 140), contactPerson: (s.contactPerson || '').slice(0, 120), phone: s.phone.trim().slice(0, 32), address: (s.address || '').slice(0, 260), categories: (s.categories || '').slice(0, 240), balanceDue: Math.max(0, Number(s.balanceDue) || 0) };
    if (s.id) await updateDoc(doc(db, 'suppliers', id), { ...payload, updatedAt: serverTimestamp() });
    else await setDoc(doc(db, 'suppliers', id), { ...payload, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    await this.writeAudit(s.id ? 'UPDATE' : 'CREATE', 'suppliers', id, payload.name); await this.refreshAll(); return id;
  }

  async saveMaterial(m: Omit<ErpMaterial, 'id' | 'createdBy'> & { id?: string }): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = m.id || makeId('MAT');
    const payload = { sku: (m.sku || `SKU-${Date.now().toString().slice(-4)}`).slice(0, 40), name: m.name.trim().slice(0, 180), category: m.category.trim().slice(0, 100), sizeSpec: (m.sizeSpec || '').slice(0, 80), unit: m.unit.trim().slice(0, 32), stockQty: Math.max(0, Number(m.stockQty) || 0), minThreshold: Math.max(0, Number(m.minThreshold) || 0), unitRate: Math.max(0, Number(m.unitRate) || 0), supplierId: m.supplierId || '', supplierName: m.supplierName || '' };
    if (m.id) await updateDoc(doc(db, 'materials', id), { ...payload, updatedAt: serverTimestamp() });
    else await setDoc(doc(db, 'materials', id), { ...payload, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    await this.writeAudit(m.id ? 'UPDATE' : 'CREATE', 'materials', id, payload.name); await this.refreshAll(); return id;
  }

  async recordInventoryTransaction(input: { material: ErpMaterial; txType: ErpInventoryTx['txType']; quantity: number; projectId?: string; projectName?: string; note?: string; }) {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const absQty = Math.abs(Number(input.quantity) || 0);
    if (absQty <= 0) throw new Error('Quantity must be > 0');
    const delta = (input.txType === 'issue_to_project' || input.txType === 'wastage') ? -absQty : absQty;
    const txId = makeId('ITX');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'inventoryTransactions', txId), {
        materialId: input.material.id,
        materialName: input.material.name.slice(0, 180),
        txType: input.txType,
        quantityDelta: delta,
        unitRate: input.material.unitRate,
        projectId: input.projectId || '',
        projectName: (input.projectName || '').slice(0, 160),
        supplierId: input.material.supplierId || '',
        note: (input.note || '').slice(0, 400),
        recordedBy: uid,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'materials', input.material.id), {
        stockQty: Math.max(0, input.material.stockQty + delta),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.WRITE, `inventoryTransactions/${txId}`);
    }
    await this.writeAudit('STOCK_TX', 'materials', input.material.id, `${input.txType}: ${delta} ${input.material.unit}`);
    await this.refreshAll();
  }

  async createPurchaseOrder(input: {
    supplier: ErpSupplier;
    projectId?: string;
    projectName?: string;
    items: PurchaseOrderLine[];
    notes?: string;
  }): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = makeId('PO');
    const poNo = `SE-PO-${Date.now().toString().slice(-6)}`;
    const totalAmount = sumMoney(input.items.map((it) => Math.max(0, it.orderedQty) * Math.max(0, it.unitRate)));
    await setDoc(doc(db, 'purchaseOrders', id), {
      poNo,
      supplierId: input.supplier.id,
      supplierName: input.supplier.name.slice(0, 160),
      projectId: input.projectId || '',
      projectName: (input.projectName || '').slice(0, 160),
      items: input.items.slice(0, 100),
      grnHistory: [],
      totalAmount,
      receivedAmount: 0,
      status: 'Ordered',
      notes: (input.notes || '').slice(0, 1000),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await this.writeAudit('CREATE_PO', 'purchaseOrders', id, `${poNo} · ${input.supplier.name} · BDT ${totalAmount}`);
    await this.refreshAll();
    return poNo;
  }

  async receiveGrn(po: ErpPurchaseOrder, note = ''): Promise<string> {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    const grnNo = `GRN-${Date.now().toString().slice(-6)}`;
    const batch = writeBatch(db);
    let grnValue = 0;
    const updatedItems = po.items.map((it) => {
      const pendingQty = Math.max(0, it.orderedQty - it.receivedQty);
      if (pendingQty <= 0) return it;
      const lineValue = Math.max(0, pendingQty * it.unitRate);
      grnValue = addMoney(grnValue, lineValue);
      const mat = this.materials().find((m) => m.id === it.materialId);
      if (mat) {
        const txId = makeId('ITX');
        batch.set(doc(db, 'inventoryTransactions', txId), {
          materialId: mat.id,
          materialName: mat.name.slice(0, 180),
          txType: 'purchase',
          quantityDelta: pendingQty,
          unitRate: it.unitRate,
          projectId: po.projectId || '',
          projectName: (po.projectName || `${po.poNo} / ${grnNo}`).slice(0, 160),
          supplierId: po.supplierId,
          note: `${grnNo} (${po.poNo}) ${note}`.trim().slice(0, 400),
          recordedBy: p.uid,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'materials', mat.id), {
          stockQty: Math.max(0, mat.stockQty + pendingQty),
          unitRate: it.unitRate > 0 ? roundMoney(it.unitRate) : mat.unitRate,
          supplierId: po.supplierId,
          supplierName: po.supplierName.slice(0, 140),
          updatedAt: serverTimestamp(),
        });
      }
      return { ...it, receivedQty: it.orderedQty };
    });

    const sup = this.suppliers().find((s) => s.id === po.supplierId);
    if (sup && grnValue > 0) {
      batch.update(doc(db, 'suppliers', sup.id), {
        balanceDue: addMoney(sup.balanceDue, grnValue),
        updatedAt: serverTimestamp(),
      });
    }

    const newGrn: GrnEntry = {
      grnNo,
      date: new Date().toISOString().slice(0, 10),
      receivedBy: p.displayName || p.email,
      totalValue: grnValue,
      note: note.trim().slice(0, 200),
    };
    batch.update(doc(db, 'purchaseOrders', po.id), {
      items: updatedItems,
      grnHistory: [newGrn, ...(po.grnHistory || [])].slice(0, 50),
      receivedAmount: addMoney(po.receivedAmount || 0, grnValue),
      status: 'Received',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await this.writeAudit('RECEIVE_GRN', 'purchaseOrders', po.id, `${grnNo} for ${po.poNo} · BDT ${grnValue}`);
    await this.refreshAll();
    return grnNo;
  }

  async submitLeaveRequest(input: { dateFrom: string; dateTo: string; reason: string; workerId?: string }): Promise<string> {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    const id = makeId('LVR');
    const d1 = new Date(input.dateFrom).getTime();
    const d2 = new Date(input.dateTo).getTime();
    const days = Number.isFinite(d1) && Number.isFinite(d2) && d2 >= d1 ? Math.max(1, Math.round((d2 - d1) / 86400_000) + 1) : 1;
    await setDoc(doc(db, 'leaveRequests', id), {
      workerUid: p.uid,
      workerId: input.workerId || '',
      workerName: (p.displayName || p.email).slice(0, 140),
      dateFrom: input.dateFrom.slice(0, 20),
      dateTo: input.dateTo.slice(0, 20),
      days,
      reason: input.reason.trim().slice(0, 500),
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await this.writeAudit('LEAVE_REQ', 'leaveRequests', id, `${p.displayName}: ${days} day(s)`);
    await this.refreshAll();
    return id;
  }

  async reviewLeaveRequest(req: ErpLeaveRequest, status: 'Approved' | 'Rejected', reviewNote = '') {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    await updateDoc(doc(db, 'leaveRequests', req.id), {
      status,
      reviewedBy: (p.displayName || p.email).slice(0, 140),
      reviewNote: reviewNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    await this.writeAudit(`LEAVE_${status.toUpperCase()}`, 'leaveRequests', req.id, `${req.workerName} (${req.dateFrom}–${req.dateTo})`);
    await this.refreshAll();
  }

  async submitAiApproval(input: {
    kind: ErpAiApproval['kind'];
    title: string;
    summary: string;
    payload: Record<string, unknown>;
  }): Promise<string> {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    const id = makeId('AIA');
    await setDoc(doc(db, 'aiApprovals', id), {
      kind: input.kind,
      title: input.title.trim().slice(0, 180),
      summary: input.summary.trim().slice(0, 600),
      payloadJson: JSON.stringify(input.payload || {}).slice(0, 8000),
      status: 'Pending',
      requestedBy: p.uid,
      requestedByName: (p.displayName || p.email).slice(0, 140),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await this.writeAudit('AI_PROPOSAL', 'aiApprovals', id, input.title);
    await this.refreshAll();
    return id;
  }

  async reviewAiApproval(item: ErpAiApproval, status: 'Approved' | 'Rejected', reviewNote = '') {
    const db = this.fb.db, p = this.fb.profile();
    if (!db || !p) throw new Error('Not signed in');
    await updateDoc(doc(db, 'aiApprovals', item.id), {
      status,
      reviewedBy: (p.displayName || p.email).slice(0, 140),
      reviewNote: reviewNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    await this.writeAudit(`AI_${status.toUpperCase()}`, 'aiApprovals', item.id, item.title);
    await this.refreshAll();
  }

  async deleteMaterial(id: string) {
    if (!this.fb.db) return;
    try { await deleteDoc(doc(this.fb.db, 'materials', id)); }
    catch (err) { this.fb.handleFirestoreError(err, OperationType.DELETE, `materials/${id}`); }
    await this.writeAudit('DELETE', 'materials', id, id);
    await this.refreshAll();
  }

  async batchIssueMaterials(entries: { material: ErpMaterial; quantity: number; projectId?: string; projectName?: string; note?: string }[]) {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const validEntries = entries.filter((e) => Number(e.quantity) > 0);
    if (validEntries.length === 0) return;
    const batch = writeBatch(db);
    const runningStock = new Map<string, number>();
    for (const entry of validEntries) {
      const qty = Math.abs(Number(entry.quantity) || 0);
      const prevStock = runningStock.has(entry.material.id)
        ? (runningStock.get(entry.material.id) as number)
        : entry.material.stockQty;
      const nextStock = Math.max(0, prevStock - qty);
      runningStock.set(entry.material.id, nextStock);

      batch.set(doc(db, 'inventoryTransactions', makeId('ITX')), {
        materialId: entry.material.id,
        materialName: entry.material.name.slice(0, 180),
        txType: 'issue_to_project',
        quantityDelta: -qty,
        unitRate: entry.material.unitRate,
        projectId: entry.projectId || '',
        projectName: (entry.projectName || '').slice(0, 160),
        supplierId: entry.material.supplierId || '',
        note: (entry.note || 'Issued from Finishing Materials Checklist').slice(0, 400),
        recordedBy: uid,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'materials', entry.material.id), {
        stockQty: nextStock,
        updatedAt: serverTimestamp(),
      });
    }
    try { await batch.commit(); }
    catch (err) { this.fb.handleFirestoreError(err, OperationType.WRITE, 'inventoryTransactions'); }
    await this.writeAudit('STOCK_BATCH_ISSUE', 'materials', validEntries[0].material.id, `Issued ${validEntries.length} items from checklist`);
    await this.refreshAll();
  }

  async batchSeedMaterials(items: { sku: string; name: string; category: string; sizeSpec?: string; unit: string; stockQty: number; minThreshold: number; unitRate: number }[]): Promise<number> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid || items.length === 0) return 0;
    const batch = writeBatch(db);
    for (const m of items.slice(0, 100)) {
      const id = makeId('MAT');
      batch.set(doc(db, 'materials', id), {
        sku: (m.sku || `SE-${Date.now().toString().slice(-4)}`).slice(0, 40),
        name: m.name.trim().slice(0, 180),
        category: m.category.trim().slice(0, 100),
        sizeSpec: (m.sizeSpec || '').slice(0, 80),
        unit: m.unit.trim().slice(0, 32),
        stockQty: Math.max(0, Number(m.stockQty) || 0),
        minThreshold: Math.max(0, Number(m.minThreshold) || 0),
        unitRate: Math.max(0, Number(m.unitRate) || 0),
        supplierId: '',
        supplierName: '',
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try { await batch.commit(); }
    catch (err) { this.fb.handleFirestoreError(err, OperationType.WRITE, 'materials'); }
    await this.writeAudit('SEED_MATERIALS', 'materials', 'batch', `Synced ${items.length} checklist items to inventory`);
    await this.refreshAll();
    return items.length;
  }

  private findMatchingMaterial(line: QuotationLineItem, materials: ErpMaterial[]): ErpMaterial | null {
    const desc = (line.description || '').trim().toLowerCase();
    if (!desc) return null;
    const exact = materials.find(
      (m) => m.name.trim().toLowerCase() === desc || m.sku.trim().toLowerCase() === desc,
    );
    if (exact) return exact;

    const catalogHit = PLUMBING_MASTER_CATALOG.find(
      (c) => c.nameBn.trim().toLowerCase() === desc || c.nameEn.trim().toLowerCase() === desc,
    );
    if (catalogHit) {
      const bnLower = catalogHit.nameBn.trim().toLowerCase();
      const enLower = catalogHit.nameEn.trim().toLowerCase();
      const catMatch = materials.find((m) => {
        const mn = m.name.trim().toLowerCase();
        return mn === bnLower || mn === enLower || m.sku.trim().toLowerCase() === catalogHit.id.toLowerCase();
      });
      if (catMatch) return catMatch;
    }

    if (desc.length >= 4) {
      return (
        materials.find((m) => {
          const mn = m.name.trim().toLowerCase();
          return mn.length >= 4 && (mn.includes(desc) || desc.includes(mn));
        }) || null
      );
    }
    return null;
  }

  async saveQuotation(
    q: Omit<ErpQuotation, 'id' | 'createdBy'> & { id?: string },
  ): Promise<{ id: string; deductedItems: string[]; lowStockAlerts: string[]; skippedReason?: string }> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = q.id || makeId('QUO'), totals = calculateQuotationTotals(q);
    const existing = q.id ? this.quotations().find((x) => x.id === q.id) : undefined;
    const alreadyDeducted = Boolean(q.stockDeducted || existing?.stockDeducted);
    const role = this.fb.currentRole();
    const canDeductStock = this.fb.isAdmin() || role === 'manager' || role === 'supervisor';

    const deductedItems: string[] = [];
    const lowStockAlerts: string[] = [];
    let skippedReason: string | undefined;

    const aggregatedDeductions = new Map<string, { material: ErpMaterial; qty: number }>();
    if (q.status === 'Approved' && !alreadyDeducted) {
      if (!canDeductStock) {
        skippedReason = 'role';
      } else {
        const inventory = this.materials();
        for (const item of q.items || []) {
          const qty = Math.max(0, Number(item.quantity) || 0);
          if (qty <= 0) continue;
          const mat = this.findMatchingMaterial(item, inventory);
          if (mat) {
            const prev = aggregatedDeductions.get(mat.id);
            if (prev) prev.qty += qty;
            else aggregatedDeductions.set(mat.id, { material: mat, qty });
          }
        }
      }
    }

    const willDeduct = aggregatedDeductions.size > 0;
    const nextStockDeducted = alreadyDeducted || willDeduct;
    const payload = {
      refNo: (q.refNo || `SE-Q-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`).slice(0, 60),
      revision: Math.max(1, Number(q.revision) || 1),
      title: q.title.trim().slice(0, 200),
      customerId: (q.customerId || '').slice(0, 128),
      customerName: q.customerName.trim().slice(0, 140),
      customerPhone: (q.customerPhone || '').slice(0, 32),
      customerAddress: (q.customerAddress || '').slice(0, 300),
      projectId: q.projectId || '',
      projectName: (q.projectName || '').slice(0, 160),
      items: (q.items || []).slice(0, 150),
      laborCharge: Math.max(0, Number(q.laborCharge) || 0),
      transportCharge: Math.max(0, Number(q.transportCharge) || 0),
      additionalExpense: Math.max(0, Number(q.additionalExpense) || 0),
      discount: totals.discount,
      vatPercent: Math.max(0, Number(q.vatPercent) || 0),
      grandTotal: totals.grandTotal,
      advanceAmount: totals.advance,
      paymentTerms: (q.paymentTerms || '').slice(0, 1000),
      validUntil: (q.validUntil || '').slice(0, 32),
      status: q.status,
      stockDeducted: nextStockDeducted,
      notes: (q.notes || '').slice(0, 1500),
    };

    try {
      const batch = writeBatch(db);
      if (q.id) batch.update(doc(db, 'quotations', id), { ...payload, updatedAt: serverTimestamp() });
      else batch.set(doc(db, 'quotations', id), { ...payload, createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

      for (const { material, qty } of aggregatedDeductions.values()) {
        const nextStock = Math.max(0, material.stockQty - qty);
        batch.set(doc(db, 'inventoryTransactions', makeId('ITX')), {
          materialId: material.id,
          materialName: material.name.slice(0, 180),
          txType: 'issue_to_project',
          quantityDelta: -qty,
          unitRate: material.unitRate,
          projectId: payload.projectId,
          projectName: payload.projectName || payload.customerName,
          supplierId: material.supplierId || '',
          note: `Auto-deducted on Quotation Approval (${payload.refNo})`.slice(0, 400),
          recordedBy: uid,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'materials', material.id), {
          stockQty: nextStock,
          updatedAt: serverTimestamp(),
        });
        deductedItems.push(`${material.name} (-${qty} ${material.unit})`);
        if (nextStock <= material.minThreshold) {
          lowStockAlerts.push(`${material.name} (${nextStock} ${material.unit})`);
        }
      }

      await batch.commit();
    } catch (err) {
      this.fb.handleFirestoreError(err, q.id ? OperationType.UPDATE : OperationType.CREATE, `quotations/${id}`);
    }

    await this.writeAudit(
      willDeduct ? 'QUO_APPROVE_STOCK' : q.id ? 'UPDATE' : 'CREATE',
      'quotations',
      id,
      willDeduct ? `${payload.refNo} (Deducted ${deductedItems.length} stock items)` : payload.refNo,
    );
    await this.refreshAll();
    return { id, deductedItems, lowStockAlerts, skippedReason };
  }

  async deleteQuotation(id: string) {
    if (!this.fb.db) return;
    try { await deleteDoc(doc(this.fb.db, 'quotations', id)); }
    catch (err) { this.fb.handleFirestoreError(err, OperationType.DELETE, `quotations/${id}`); }
    await this.writeAudit('DELETE', 'quotations', id, id); await this.refreshAll();
  }

  async addFinanceEntry(entry: Omit<ErpFinanceEntry, 'id' | 'createdBy' | 'refNo'>, idempotencyKey?: string): Promise<string> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const id = idempotencyKey ? sanitizeIdempotencyId(idempotencyKey) : makeId('FIN');
    const safeAmount = Math.max(0, roundMoney(entry.amount));
    const docRef = doc(db, 'financeEntries', id);
    if (idempotencyKey) {
      const existing = await getDoc(docRef);
      if (existing.exists()) {
        return String(existing.data()['refNo'] || id);
      }
    }
    const refNo = `SE-F-${Date.now().toString().slice(-6)}`;
    try {
      await setDoc(docRef, { refNo, entryType: entry.entryType, category: entry.category.trim().slice(0, 100), amount: safeAmount, date: entry.date.slice(0, 32), projectId: entry.projectId || '', projectName: (entry.projectName || '').slice(0, 160), partyName: (entry.partyName || '').slice(0, 160), paymentMethod: entry.paymentMethod, description: (entry.description || '').slice(0, 1000), createdBy: uid, createdAt: serverTimestamp() });
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.CREATE, `financeEntries/${id}`);
    }
    await this.writeAudit('FINANCE', 'financeEntries', id, `${entry.entryType} BDT ${addMoney(safeAmount, 0).toFixed(2)}`);
    await this.refreshAll();
    return refNo;
  }

  async deleteFinanceEntry(id: string) {
    if (!this.fb.db) return;
    try { await deleteDoc(doc(this.fb.db, 'financeEntries', id)); }
    catch (err) { this.fb.handleFirestoreError(err, OperationType.DELETE, `financeEntries/${id}`); }
    await this.writeAudit('DELETE', 'financeEntries', id, id); await this.refreshAll();
  }

  async issueOfficialDocument(input: { refNo: string; docType: OfficialDocType; title: string; partyName?: string; projectName?: string; amount?: number; status: OfficialDocStatus; }): Promise<ErpOfficialDocument> {
    const db = this.fb.db, uid = this.fb.profile()?.uid;
    if (!db || !uid) throw new Error('Not signed in');
    const baseRef = input.refNo.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 48);
    const alreadyExists = this.documents().some((d) => d.refNo === baseRef);
    const safeRef = alreadyExists ? `${baseRef}-${Date.now().toString(36).slice(-4).toUpperCase()}`.slice(0, 60) : baseRef;
    const issuedAt = new Date().toISOString().slice(0, 10);
    const checksum = computeDocChecksum(safeRef, input.docType, issuedAt);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'documents', safeRef), {
        refNo: safeRef, docType: input.docType, title: input.title.trim().slice(0, 200),
        partyName: (input.partyName || '').slice(0, 160), projectName: (input.projectName || '').slice(0, 160),
        amount: Math.max(0, Number(input.amount) || 0), status: input.status, issuedAt, checksum, issuedBy: uid,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'publicDocVerify', safeRef), {
        refNo: safeRef, docType: input.docType, company: 'SOHEL ENTERPRISE', issuedAt, status: input.status, checksum,
      });
      await batch.commit();
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.CREATE, `documents/${safeRef}`);
    }
    await this.writeAudit('ISSUE_DOC', 'documents', safeRef, `${input.docType} ${safeRef}`); await this.refreshAll();
    return { id: safeRef, refNo: safeRef, docType: input.docType, title: input.title, partyName: input.partyName || '', projectName: input.projectName || '', amount: Math.max(0, Number(input.amount) || 0), status: input.status, issuedAt, checksum, issuedBy: uid };
  }

  async lookupPublicVerification(refNo: string): Promise<ErpPublicVerifyRecord | null> {
    const db = this.fb.db; if (!db) return null;
    const safeRef = refNo.trim().replace(/[^a-zA-Z0-9._-]/g, ''); if (!safeRef) return null;
    try {
      const snap = await getDoc(doc(db, 'publicDocVerify', safeRef));
      if (!snap.exists()) return null;
      const d = snap.data();
      return { refNo: String(d['refNo'] || safeRef), docType: String(d['docType'] || ''), company: String(d['company'] || 'SOHEL ENTERPRISE'), issuedAt: String(d['issuedAt'] || ''), status: (d['status'] as OfficialDocStatus) || 'Issued', checksum: String(d['checksum'] || '') };
    } catch { return null; }
  }

  async updateUserRoleAndStatus(uid: string, role: ErpRole, status: UserStatus) {
    const db = this.fb.db; if (!db || !this.fb.isAdmin()) throw new Error('Admin access required');
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), { role, status, updatedAt: serverTimestamp() });
      const adminRef = doc(db, 'admins', uid);
      if (role === 'admin' && status === 'active') {
        const target = this.managedUsers().find((u) => u.uid === uid);
        batch.set(adminRef, { uid, email: target?.email || '', grantedAt: serverTimestamp() });
      } else {
        batch.delete(adminRef);
      }
      await batch.commit();
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
    await this.writeAudit('RBAC_UPDATE', 'users', uid, `${role} / ${status}`); await this.refreshAll();
  }

  async saveSettings(s: ErpCompanySettings) {
    const db = this.fb.db, uid = this.fb.profile()?.uid; if (!db || !uid || !this.fb.isAdmin()) throw new Error('Admin access required');
    try {
      await setDoc(doc(db, 'settings', 'company'), { companyName: s.companyName.trim().slice(0, 140), tagline: s.tagline.trim().slice(0, 240), phone: s.phone.trim().slice(0, 40), email: s.email.trim().slice(0, 160), address: s.address.trim().slice(0, 300), defaultVatPercent: Math.min(100, Math.max(0, Number(s.defaultVatPercent) || 0)), quotationValidityDays: Math.min(365, Math.max(1, Number(s.quotationValidityDays) || 15)), updatedBy: uid, updatedAt: serverTimestamp() });
    } catch (err) {
      this.fb.handleFirestoreError(err, OperationType.WRITE, 'settings/company');
    }
    await this.writeAudit('SETTINGS', 'settings', 'company', 'Updated settings'); await this.refreshAll();
  }

  exportBackupJson(): string {
    return JSON.stringify({ exportedAt: new Date().toISOString(), company: 'SOHEL ENTERPRISE', data: { customers: this.customers(), projects: this.projects(), contractors: this.contractors(), workers: this.workers(), attendance: this.attendance(), suppliers: this.suppliers(), materials: this.materials(), inventoryTransactions: this.inventoryTransactions(), quotations: this.quotations(), financeEntries: this.financeEntries(), documents: this.documents(), settings: this.settings() } }, null, 2);
  }
}
