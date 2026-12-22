import {Injectable, signal, computed, effect, inject, PLATFORM_ID} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {isPlatformBrowser} from '@angular/common';
import { firstValueFrom } from 'rxjs';

export type StockStatus = 'Out of Stock' | 'Low' | 'Normal' | 'High';

export type StockTransactionType =
  | 'restock'
  | 'usage'
  | 'site_deduction'
  | 'site_return'
  | 'checklist_sync'
  | 'adjustment';

export interface SiteMaterial {
  name: string;
  qty: string;
  status: string;
  stockDeducted?: boolean;
}

export interface SiteProfile {
  id: number;
  controlNumber: string;
  siteName: string;
  customerName: string;
  mobileNumber: string;
  location: string;
  address: string;
  duration: string;
  startDate: string;
  status: 'In Progress' | 'Completed' | 'Pending';
  remarks: string;
  height?: string;
  span?: string;
  panelFinishing?: string;
  imageUrl?: string;
  materials: SiteMaterial[];
}

export interface QuotationItem {
  id: number;
  name: string;
  qty: string;
  rate: string;
}

export interface Quotation {
  id: number;
  quotationNo: string;
  customerName: string;
  date: string;
  items: QuotationItem[];
  validUntil: string;
}

export interface TaskList {
  id: number;
  title: string;
  items: { text: string; completed: boolean; priority?: 'High' | 'Medium' | 'Low' }[];
  date: string;
}

export interface ServiceRequest {
  id: number;
  trackingNumber: string;
  customerName: string;
  mobileNumber: string;
  address: string;
  requestType: 'quote' | 'issue'; // 'quote' -> কোটেশন অনুরোধ, 'issue' -> প্লাম্বিং সমস্যা
  serviceCategory: string; // পাইপলাইন ও ড্রেনেজ, লিক ও মেরামত, ইত্যাদি
  description: string;
  urgency: 'normal' | 'urgent' | 'emergency';
  expectedDate?: string;
  date: string;
  status: 'Pending' | 'Contacted' | 'In Progress' | 'Resolved' | 'Cancelled';
  assignedEmployeeName?: string;
}

export interface InventoryItem {
  id: number;
  checklistItemId?: number;
  sku: string;
  name: string;
  englishName: string;
  brand: string;
  unit: string;
  category: string;
  currentStock: number;
  minStockThreshold: number;
  unitRate: number;
  status: StockStatus;
  lastUpdated: string;
}

export interface StockTransaction {
  id: number;
  itemId: number;
  itemName: string;
  type: StockTransactionType;
  quantityChange: number;
  previousStock: number;
  newStock: number;
  source: string;
  note: string;
  timestamp: string;
}

export interface ChecklistSyncPayload {
  id: number;
  name: string;
  englishName: string;
  brand: string;
  qty: string;
  rate: string;
  checked?: boolean;
}

export interface StockAdjustmentResult {
  item: InventoryItem;
  crossedLow: boolean;
  outOfStock: boolean;
  previousStock: number;
}

export function parseNumericValue(val: string | number | undefined | null): number {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const bengaliToEnglish: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  const engVal = val.split('').map(char => bengaliToEnglish[char] || char).join('');
  const parsed = parseFloat(engVal.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function computeStockStatus(currentStock: number, minThreshold: number): StockStatus {
  const safeThreshold = Math.max(0, minThreshold);
  if (currentStock <= 0) return 'Out of Stock';
  if (currentStock <= safeThreshold) return 'Low';
  if (currentStock >= Math.max(safeThreshold * 4, 25)) return 'High';
  return 'Normal';
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function inferCategoryAndUnit(name: string, englishName: string): { category: string; unit: string } {
  const combined = `${name} ${englishName}`.toLowerCase();
  if (combined.includes('cement') || combined.includes('সিমেন্ট')) {
    return { category: 'সিমেন্ট ও কেমিক্যাল', unit: 'ব্যাগ' };
  }
  if (combined.includes('putty') || combined.includes('পুটিং')) {
    return { category: 'সিমেন্ট ও কেমিক্যাল', unit: 'কেজি' };
  }
  if (combined.includes('pipe') || combined.includes('পাইপ')) {
    return { category: 'পাইপ ও কানেক্টর', unit: 'পিস' };
  }
  if (combined.includes('mixer') || combined.includes('মিক্সার') || combined.includes('cock') || combined.includes('কক') || combined.includes('tap') || combined.includes('কল')) {
    return { category: 'কল ও মিক্সার', unit: 'পিস' };
  }
  if (combined.includes('commode') || combined.includes('কমোড') || combined.includes('pan') || combined.includes('প্যান')) {
    return { category: 'কমোড ও প্যান', unit: 'সেট' };
  }
  if (combined.includes('basin') || combined.includes('বেসিন')) {
    return { category: 'বেসিন ও ফিটিংস', unit: 'পিস' };
  }
  return { category: 'বাথরুম এক্সেসরিজ', unit: 'পিস' };
}

function buildSku(id: number, englishName: string): string {
  const prefix = (englishName || 'MAT')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4) || 'MAT';
  return `SE-${prefix}-${String(id).padStart(3, '0')}`;
}

const DEFAULT_FINISHING_ITEMS: Omit<InventoryItem, 'sku' | 'status' | 'lastUpdated'>[] = [
  { id: 1, checklistItemId: 1, name: 'বেসিন', englishName: 'Basin', brand: 'RAK', unit: 'পিস', category: 'বেসিন ও ফিটিংস', currentStock: 14, minStockThreshold: 5, unitRate: 3500 },
  { id: 2, checklistItemId: 2, name: 'বেসিনের স্ট্যান্ড', englishName: 'Basin Stand', brand: 'RAK', unit: 'পিস', category: 'বেসিন ও ফিটিংস', currentStock: 12, minStockThreshold: 4, unitRate: 1200 },
  { id: 3, checklistItemId: 3, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: 'Sharif', unit: 'পিস', category: 'কল ও মিক্সার', currentStock: 4, minStockThreshold: 5, unitRate: 2800 },
  { id: 4, checklistItemId: 4, name: 'বেসিন কল', englishName: 'Basin Tap', brand: 'RFL', unit: 'পিস', category: 'কল ও মিক্সার', currentStock: 26, minStockThreshold: 8, unitRate: 650 },
  { id: 5, checklistItemId: 5, name: 'ম্যাজিক পাইপ', englishName: 'Magic Pipe', brand: 'RFL', unit: 'পিস', category: 'পাইপ ও কানেক্টর', currentStock: 30, minStockThreshold: 10, unitRate: 120 },
  { id: 6, checklistItemId: 6, name: 'কানেকশন পাইপ', englishName: 'Connection Pipe', brand: 'RFL', unit: 'পিস', category: 'পাইপ ও কানেক্টর', currentStock: 6, minStockThreshold: 10, unitRate: 180 },
  { id: 7, checklistItemId: 7, name: 'টি-কক', englishName: 'T-Cock', brand: 'Sharif', unit: 'পিস', category: 'কল ও মিক্সার', currentStock: 18, minStockThreshold: 6, unitRate: 450 },
  { id: 8, checklistItemId: 8, name: 'বেসিনের পুটিং', englishName: 'Basin Putty', brand: 'Local', unit: 'কেজি', category: 'সিমেন্ট ও কেমিক্যাল', currentStock: 15, minStockThreshold: 5, unitRate: 90 },
  { id: 9, checklistItemId: 9, name: 'সাবান দানি', englishName: 'Soap Case', brand: 'RFL', unit: 'পিস', category: 'বাথরুম এক্সেসরিজ', currentStock: 22, minStockThreshold: 6, unitRate: 250 },
  { id: 10, checklistItemId: 10, name: 'আয়না', englishName: 'Mirror', brand: 'Nasir', unit: 'পিস', category: 'বাথরুম এক্সেসরিজ', currentStock: 9, minStockThreshold: 4, unitRate: 1400 },
  { id: 11, checklistItemId: 11, name: 'গ্লাস সেলফ', englishName: 'Glass Shelf', brand: 'Nasir', unit: 'পিস', category: 'বাথরুম এক্সেসরিজ', currentStock: 3, minStockThreshold: 5, unitRate: 850 },
  { id: 12, checklistItemId: 12, name: 'টাওয়াল রেল', englishName: 'Towel Rail', brand: 'Sharif', unit: 'পিস', category: 'বাথরুম এক্সেসরিজ', currentStock: 14, minStockThreshold: 5, unitRate: 750 },
  { id: 13, checklistItemId: 13, name: 'বিব কক', englishName: 'Bib Cock', brand: 'RFL', unit: 'পিস', category: 'কল ও মিক্সার', currentStock: 28, minStockThreshold: 10, unitRate: 420 },
  { id: 14, checklistItemId: 14, name: 'প্লাস্টিক ম্যাজিক পাইপ', englishName: 'Plastic Magic Pipe', brand: 'RFL', unit: 'পিস', category: 'পাইপ ও কানেক্টর', currentStock: 20, minStockThreshold: 8, unitRate: 95 },
  { id: 15, checklistItemId: 15, name: 'প্যান এর ফিনিক্স', englishName: 'Pan Fittings', brand: 'RFL', unit: 'সেট', category: 'কমোড ও প্যান', currentStock: 10, minStockThreshold: 4, unitRate: 350 },
  { id: 16, checklistItemId: 16, name: 'কমোড', englishName: 'Commode', brand: 'RAK', unit: 'সেট', category: 'কমোড ও প্যান', currentStock: 7, minStockThreshold: 4, unitRate: 8500 },
  { id: 17, checklistItemId: 17, name: 'কমোড এক্সেসরিজ', englishName: 'Commode Accessories', brand: 'RAK', unit: 'সেট', category: 'কমোড ও প্যান', currentStock: 11, minStockThreshold: 4, unitRate: 1650 },
  { id: 18, checklistItemId: 18, name: 'কমোড এর লাট', englishName: 'Commode Seat', brand: 'RAK', unit: 'পিস', category: 'কমোড ও প্যান', currentStock: 0, minStockThreshold: 4, unitRate: 1100 },
  { id: 19, checklistItemId: 19, name: 'বিব লং কক', englishName: 'Bib Long Cock', brand: 'Sharif', unit: 'পিস', category: 'কল ও মিক্সার', currentStock: 16, minStockThreshold: 6, unitRate: 580 },
  { id: 20, checklistItemId: 20, name: 'টিস্যু বক্স', englishName: 'Tissue Box', brand: 'RFL', unit: 'পিস', category: 'বাথরুম এক্সেসরিজ', currentStock: 19, minStockThreshold: 6, unitRate: 320 },
  { id: 21, checklistItemId: 21, name: 'হাই প্যান', englishName: 'High Pan', brand: 'RAK', unit: 'সেট', category: 'কমোড ও প্যান', currentStock: 5, minStockThreshold: 3, unitRate: 4200 },
  { id: 22, checklistItemId: 32, name: 'সাদা সিমেন্ট', englishName: 'White Cement', brand: 'Seven Rings', unit: 'ব্যাগ', category: 'সিমেন্ট ও কেমিক্যাল', currentStock: 2, minStockThreshold: 5, unitRate: 480 },
];

function createDefaultInventory(): InventoryItem[] {
  const now = new Date().toISOString();
  return DEFAULT_FINISHING_ITEMS.map(item => ({
    ...item,
    sku: buildSku(item.id, item.englishName),
    status: computeStockStatus(item.currentStock, item.minStockThreshold),
    lastUpdated: now,
  }));
}

@Injectable({providedIn: 'root'})
export class DataService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  sites = signal<SiteProfile[]>([]);
  quotations = signal<Quotation[]>([]);
  taskLists = signal<TaskList[]>([]);
  serviceRequests = signal<ServiceRequest[]>([]);
  inventory = signal<InventoryItem[]>([]);
  stockTransactions = signal<StockTransaction[]>([]);
  isLoaded = signal(false);
  error = signal<string | null>(null);
  private isInitialLoad = true;

  lowStockItems = computed(() =>
    this.inventory().filter(item => item.status === 'Low')
  );

  outOfStockItems = computed(() =>
    this.inventory().filter(item => item.status === 'Out of Stock')
  );

  alertStockCount = computed(() =>
    this.lowStockItems().length + this.outOfStockItems().length
  );

  totalStockValue = computed(() =>
    this.inventory().reduce((sum, item) => sum + (item.currentStock * item.unitRate), 0)
  );

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.loadData();
      effect(() => {
        const sites = this.sites();
        const quotations = this.quotations();
        const taskLists = this.taskLists();
        const serviceRequests = this.serviceRequests();
        const inventory = this.inventory();
        const stockTransactions = this.stockTransactions();
        const loaded = this.isLoaded();

        if (loaded && !this.isInitialLoad) {
          this.saveData(sites, quotations, taskLists, serviceRequests, inventory, stockTransactions);
        }
      });
    } else {
      this.inventory.set(createDefaultInventory());
      this.isLoaded.set(true);
      this.isInitialLoad = false;
    }
  }

  private normalizeInventoryList(list: InventoryItem[]): InventoryItem[] {
    return list.map(item => ({
      ...item,
      currentStock: Math.max(0, Number(item.currentStock) || 0),
      minStockThreshold: Math.max(0, Number(item.minStockThreshold) || 0),
      unitRate: Math.max(0, Number(item.unitRate) || 0),
      status: computeStockStatus(
        Math.max(0, Number(item.currentStock) || 0),
        Math.max(0, Number(item.minStockThreshold) || 0)
      ),
    }));
  }

  private async loadData() {
    try {
      if (isPlatformBrowser(this.platformId)) {
        const localTasks = localStorage.getItem('sohel_tasks');
        if (localTasks) {
          try {
            const parsed = JSON.parse(localTasks);
            if (Array.isArray(parsed)) this.taskLists.set(parsed);
          } catch (e) {
            console.error('Failed to parse local task data', e);
          }
        }

        const localSites = localStorage.getItem('sohel_sites');
        if (localSites) {
          try {
            const parsed = JSON.parse(localSites);
            if (Array.isArray(parsed)) this.sites.set(parsed);
          } catch (e) {
            console.error('Failed to parse local site data', e);
          }
        }

        const localQuotes = localStorage.getItem('sohel_quotations');
        if (localQuotes) {
          try {
            const parsed = JSON.parse(localQuotes);
            if (Array.isArray(parsed)) this.quotations.set(parsed);
          } catch (e) {
            console.error('Failed to parse local quotations data', e);
          }
        }

        const localRequests = localStorage.getItem('sohel_requests');
        if (localRequests) {
          try {
            const parsed = JSON.parse(localRequests);
            if (Array.isArray(parsed)) this.serviceRequests.set(parsed);
          } catch (e) {
            console.error('Failed to parse local requests data', e);
          }
        }

        const localInventory = localStorage.getItem('sohel_inventory');
        if (localInventory) {
          try {
            const parsed = JSON.parse(localInventory);
            if (Array.isArray(parsed) && parsed.length > 0) {
              this.inventory.set(this.normalizeInventoryList(parsed));
            }
          } catch (e) {
            console.error('Failed to parse local inventory data', e);
          }
        }

        const localTransactions = localStorage.getItem('sohel_stock_transactions');
        if (localTransactions) {
          try {
            const parsed = JSON.parse(localTransactions);
            if (Array.isArray(parsed)) this.stockTransactions.set(parsed);
          } catch (e) {
            console.error('Failed to parse local stock transactions', e);
          }
        }
      }

      const data = await firstValueFrom(this.http.get<{
        sites: SiteProfile[];
        quotations: Quotation[];
        taskLists: TaskList[];
        serviceRequests?: ServiceRequest[];
        inventory?: InventoryItem[];
        stockTransactions?: StockTransaction[];
      }>('/api/data'));

      if (data) {
        if (Array.isArray(data.sites) && data.sites.length > 0) {
          this.sites.set(data.sites);
        }
        if (Array.isArray(data.quotations) && data.quotations.length > 0) {
          this.quotations.set(data.quotations);
        }
        if (Array.isArray(data.serviceRequests) && data.serviceRequests.length > 0) {
          this.serviceRequests.set(data.serviceRequests);
        }
        if (Array.isArray(data.taskLists) && data.taskLists.length > 0) {
          this.taskLists.set(data.taskLists);
        }
        if (Array.isArray(data.inventory) && data.inventory.length > 0) {
          this.inventory.set(this.normalizeInventoryList(data.inventory));
        }
        if (Array.isArray(data.stockTransactions) && data.stockTransactions.length > 0) {
          this.stockTransactions.set(data.stockTransactions);
        }
      }

      if (this.inventory().length === 0) {
        this.inventory.set(createDefaultInventory());
      }
      this.error.set(null);
    } catch (e) {
      console.warn('Server sync offline or unavailable during initial load, using local browser data:', e);
      if (this.inventory().length === 0) {
        this.inventory.set(createDefaultInventory());
      }
    } finally {
      this.isLoaded.set(true);
      setTimeout(() => {
        this.isInitialLoad = false;
      }, 100);
    }
  }

  private async saveData(
    sites: SiteProfile[],
    quotations: Quotation[],
    taskLists: TaskList[],
    serviceRequests: ServiceRequest[],
    inventory: InventoryItem[],
    stockTransactions: StockTransaction[]
  ) {
    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem('sohel_tasks', JSON.stringify(taskLists));
        localStorage.setItem('sohel_sites', JSON.stringify(sites));
        localStorage.setItem('sohel_quotations', JSON.stringify(quotations));
        localStorage.setItem('sohel_requests', JSON.stringify(serviceRequests));
        localStorage.setItem('sohel_inventory', JSON.stringify(inventory));
        localStorage.setItem('sohel_stock_transactions', JSON.stringify(stockTransactions.slice(0, 300)));
      } catch (storageError) {
        console.error('Local storage write failure:', storageError);
        if (storageError instanceof DOMException &&
            (storageError.name === 'QuotaExceededError' || storageError.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
          this.error.set('ব্রাউজার মেমোরি পূর্ণ হয়ে গেছে! অপ্রয়োজনীয় বড় ছবি বা তথ্য মুছে দিন। (Browser Quota Exceeded)');
          return;
        }
      }
    }

    try {
      await firstValueFrom(this.http.post('/api/data', {
        sites,
        quotations,
        taskLists,
        serviceRequests,
        inventory,
        stockTransactions: stockTransactions.slice(0, 300)
      }));
      this.error.set(null);
    } catch (e) {
      console.warn('Data saved locally in browser, server sync pending or offline:', e);
    }
  }

  private appendTransaction(entry: Omit<StockTransaction, 'id' | 'timestamp'>) {
    const newTx: StockTransaction = {
      ...entry,
      id: Date.now() + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString()
    };
    this.stockTransactions.update(prev => [newTx, ...prev].slice(0, 300));
  }

  findInventoryItem(name: string, checklistItemId?: number, englishName?: string): InventoryItem | undefined {
    const list = this.inventory();
    if (checklistItemId !== undefined) {
      const byChecklistId = list.find(i => i.checklistItemId === checklistItemId);
      if (byChecklistId) return byChecklistId;
    }
    const normName = normalizeText(name || '');
    if (normName) {
      const byName = list.find(i => normalizeText(i.name) === normName);
      if (byName) return byName;
    }
    const normEng = normalizeText(englishName || '');
    if (normEng) {
      const byEng = list.find(i => normalizeText(i.englishName) === normEng);
      if (byEng) return byEng;
    }
    return undefined;
  }

  syncChecklistCatalog(checklistItems: ChecklistSyncPayload[]): { addedCount: number; updatedCount: number } {
    if (!Array.isArray(checklistItems) || checklistItems.length === 0) {
      return { addedCount: 0, updatedCount: 0 };
    }

    const current = this.inventory().length > 0 ? [...this.inventory()] : createDefaultInventory();
    let maxId = current.reduce((max, i) => Math.max(max, i.id), 0);
    let addedCount = 0;
    let updatedCount = 0;
    const now = new Date().toISOString();
    const addedTransactions: Omit<StockTransaction, 'id' | 'timestamp'>[] = [];

    for (const cItem of checklistItems) {
      const normName = normalizeText(cItem.name || '');
      const normEng = normalizeText(cItem.englishName || '');
      if (!normName && !normEng) continue;

      const existingIdx = current.findIndex(inv =>
        (inv.checklistItemId !== undefined && inv.checklistItemId === cItem.id) ||
        (normName && normalizeText(inv.name) === normName) ||
        (normEng && normalizeText(inv.englishName) === normEng)
      );

      const parsedRate = parseNumericValue(cItem.rate);

      if (existingIdx >= 0) {
        const existing = current[existingIdx];
        let changed = false;
        const updated: InventoryItem = { ...existing };

        if (cItem.brand?.trim() && cItem.brand.trim() !== existing.brand) {
          updated.brand = cItem.brand.trim();
          changed = true;
        }
        if (parsedRate > 0 && parsedRate !== existing.unitRate) {
          updated.unitRate = parsedRate;
          changed = true;
        }
        if (cItem.englishName?.trim() && !existing.englishName) {
          updated.englishName = cItem.englishName.trim();
          changed = true;
        }
        if (changed) {
          updated.lastUpdated = now;
          current[existingIdx] = updated;
          updatedCount++;
        }
      } else {
        maxId++;
        const inferred = inferCategoryAndUnit(cItem.name, cItem.englishName);
        const initialStock = Math.max(0, parseNumericValue(cItem.qty));
        const minStockThreshold = 5;
        const newItem: InventoryItem = {
          id: maxId,
          checklistItemId: cItem.id,
          sku: buildSku(maxId, cItem.englishName),
          name: cItem.name.trim(),
          englishName: (cItem.englishName || '').trim(),
          brand: (cItem.brand || '').trim(),
          unit: inferred.unit,
          category: inferred.category,
          currentStock: initialStock,
          minStockThreshold,
          unitRate: parsedRate,
          status: computeStockStatus(initialStock, minStockThreshold),
          lastUpdated: now,
        };
        current.push(newItem);
        addedCount++;
        addedTransactions.push({
          itemId: newItem.id,
          itemName: newItem.name,
          type: 'checklist_sync',
          quantityChange: initialStock,
          previousStock: 0,
          newStock: initialStock,
          source: 'ফিনিশিং চেকলিস্ট',
          note: 'চেকলিস্ট থেকে স্বয়ংক্রিয়ভাবে ইনভেন্টরিতে যুক্ত'
        });
      }
    }

    if (addedCount > 0 || updatedCount > 0) {
      this.inventory.set(current);
      addedTransactions.forEach(tx => this.appendTransaction(tx));
    }

    return { addedCount, updatedCount };
  }

  adjustStock(
    itemId: number,
    delta: number,
    type: StockTransactionType,
    source: string,
    note: string
  ): StockAdjustmentResult | null {
    const existing = this.inventory().find(i => i.id === itemId);
    if (!existing) return null;

    const previousStock = existing.currentStock;
    const newStock = Math.max(0, Number((previousStock + delta).toFixed(2)));
    const actualChange = Number((newStock - previousStock).toFixed(2));
    const newStatus = computeStockStatus(newStock, existing.minStockThreshold);
    const updatedItem: InventoryItem = {
      ...existing,
      currentStock: newStock,
      status: newStatus,
      lastUpdated: new Date().toISOString()
    };

    this.inventory.update(prev => prev.map(i => i.id === itemId ? updatedItem : i));
    this.appendTransaction({
      itemId: existing.id,
      itemName: existing.name,
      type,
      quantityChange: actualChange,
      previousStock,
      newStock,
      source,
      note
    });

    const crossedLow = previousStock > existing.minStockThreshold && newStatus === 'Low';
    const outOfStock = previousStock > 0 && newStatus === 'Out of Stock';
    return { item: updatedItem, crossedLow, outOfStock, previousStock };
  }

  setStockLevel(itemId: number, newStockValue: number, source: string, note: string): StockAdjustmentResult | null {
    const existing = this.inventory().find(i => i.id === itemId);
    if (!existing) return null;
    const safeNew = Math.max(0, Number(newStockValue) || 0);
    const delta = safeNew - existing.currentStock;
    return this.adjustStock(itemId, delta, 'adjustment', source, note);
  }

  upsertInventoryItem(payload: {
    id?: number;
    name: string;
    englishName: string;
    brand: string;
    unit: string;
    category: string;
    currentStock: number;
    minStockThreshold: number;
    unitRate: number;
  }): InventoryItem {
    const now = new Date().toISOString();
    const safeStock = Math.max(0, Number(payload.currentStock) || 0);
    const safeThreshold = Math.max(0, Number(payload.minStockThreshold) || 0);
    const safeRate = Math.max(0, Number(payload.unitRate) || 0);

    if (payload.id) {
      const existing = this.inventory().find(i => i.id === payload.id);
      if (existing) {
        const updated: InventoryItem = {
          ...existing,
          name: payload.name.trim(),
          englishName: payload.englishName.trim(),
          brand: payload.brand.trim(),
          unit: payload.unit.trim() || 'পিস',
          category: payload.category.trim() || 'বাথরুম এক্সেসরিজ',
          currentStock: safeStock,
          minStockThreshold: safeThreshold,
          unitRate: safeRate,
          status: computeStockStatus(safeStock, safeThreshold),
          lastUpdated: now
        };
        this.inventory.update(prev => prev.map(i => i.id === payload.id ? updated : i));
        if (existing.currentStock !== safeStock) {
          this.appendTransaction({
            itemId: updated.id,
            itemName: updated.name,
            type: 'adjustment',
            quantityChange: Number((safeStock - existing.currentStock).toFixed(2)),
            previousStock: existing.currentStock,
            newStock: safeStock,
            source: 'ইনভেন্টরি এডিট',
            note: 'আইটেম তথ্য হালনাগাদের সময় স্টক পরিবর্তন'
          });
        }
        return updated;
      }
    }

    const nextId = this.inventory().reduce((max, i) => Math.max(max, i.id), 0) + 1;
    const newItem: InventoryItem = {
      id: nextId,
      sku: buildSku(nextId, payload.englishName),
      name: payload.name.trim(),
      englishName: payload.englishName.trim(),
      brand: payload.brand.trim(),
      unit: payload.unit.trim() || 'পিস',
      category: payload.category.trim() || 'বাথরুম এক্সেসরিজ',
      currentStock: safeStock,
      minStockThreshold: safeThreshold,
      unitRate: safeRate,
      status: computeStockStatus(safeStock, safeThreshold),
      lastUpdated: now
    };
    this.inventory.update(prev => [newItem, ...prev]);
    if (safeStock > 0) {
      this.appendTransaction({
        itemId: newItem.id,
        itemName: newItem.name,
        type: 'restock',
        quantityChange: safeStock,
        previousStock: 0,
        newStock: safeStock,
        source: 'নতুন আইটেম',
        note: 'প্রারম্ভিক মজুদ যুক্ত করা হয়েছে'
      });
    }
    return newItem;
  }

  deleteInventoryItem(id: number) {
    this.inventory.update(prev => prev.filter(i => i.id !== id));
  }

  deductStockForMaterials(
    materials: { name: string; qty: string; englishName?: string; checklistItemId?: number }[],
    source: string,
    transactionType: StockTransactionType = 'site_deduction'
  ): { deductedCount: number; flaggedItems: InventoryItem[] } {
    let deductedCount = 0;
    const flaggedMap = new Map<number, InventoryItem>();

    for (const mat of materials) {
      const qty = parseNumericValue(mat.qty);
      if (qty <= 0 || !mat.name?.trim()) continue;
      const invItem = this.findInventoryItem(mat.name, mat.checklistItemId, mat.englishName);
      if (!invItem) continue;
      const result = this.adjustStock(
        invItem.id,
        -qty,
        transactionType,
        source,
        `${source}-এ ${qty} ${invItem.unit} ব্যবহার/বরাদ্দ`
      );
      if (result) {
        deductedCount++;
        if (result.item.status === 'Low' || result.item.status === 'Out of Stock') {
          flaggedMap.set(result.item.id, result.item);
        }
      }
    }

    return { deductedCount, flaggedItems: Array.from(flaggedMap.values()) };
  }

  returnStockForMaterial(materialName: string, qtyStr: string, source: string): StockAdjustmentResult | null {
    const qty = parseNumericValue(qtyStr);
    if (qty <= 0 || !materialName?.trim()) return null;
    const invItem = this.findInventoryItem(materialName);
    if (!invItem) return null;
    return this.adjustStock(
      invItem.id,
      qty,
      'site_return',
      source,
      `${source} থেকে ${qty} ${invItem.unit} ফেরত এসেছে`
    );
  }

  updateSiteMaterialStatus(siteId: number, materialIndex: number, newStatus: string): StockAdjustmentResult | null {
    const site = this.sites().find(s => s.id === siteId);
    if (!site || !site.materials[materialIndex]) return null;
    const mat = site.materials[materialIndex];
    const wasDeducted = Boolean(mat.stockDeducted);
    let result: StockAdjustmentResult | null = null;
    let shouldMarkDeducted = wasDeducted;

    if ((newStatus === 'Delivered' || newStatus === 'Used') && !wasDeducted) {
      const invItem = this.findInventoryItem(mat.name);
      const qty = parseNumericValue(mat.qty);
      if (invItem && qty > 0) {
        result = this.adjustStock(
          invItem.id,
          -qty,
          'site_deduction',
          site.siteName,
          `সাইটে "${newStatus === 'Delivered' ? 'পৌঁছেছে' : 'ব্যবহৃত'}" হিসেবে স্টক কর্তন`
        );
        shouldMarkDeducted = true;
      }
    } else if (newStatus === 'Returned' && wasDeducted) {
      result = this.returnStockForMaterial(mat.name, mat.qty, site.siteName);
      shouldMarkDeducted = false;
    }

    this.sites.update(prev => prev.map(s => {
      if (s.id !== siteId) return s;
      const materials = s.materials.map((m, idx) =>
        idx === materialIndex ? { ...m, status: newStatus, stockDeducted: shouldMarkDeducted } : m
      );
      return { ...s, materials };
    }));

    return result;
  }

  createServiceRequest(data: Partial<ServiceRequest>): ServiceRequest {
    const trackingNo = `SR-${Math.floor(10000 + Math.random() * 90000)}`;
    const newRequest: ServiceRequest = {
      id: Date.now(),
      trackingNumber: trackingNo,
      customerName: data.customerName || '',
      mobileNumber: data.mobileNumber || '',
      address: data.address || '',
      requestType: data.requestType || 'issue',
      serviceCategory: data.serviceCategory || 'অন্যান্য',
      description: data.description || '',
      urgency: data.urgency || 'normal',
      expectedDate: data.expectedDate || '',
      date: new Date().toLocaleDateString('bn-BD'),
      status: 'Pending',
      assignedEmployeeName: data.assignedEmployeeName || 'অনির্ধারিত'
    };
    this.serviceRequests.update(prev => [newRequest, ...prev]);
    return newRequest;
  }

  deleteServiceRequest(id: number) {
    this.serviceRequests.update(prev => prev.filter(r => r.id !== id));
  }

  updateServiceRequestStatus(id: number, status: ServiceRequest['status']) {
    this.serviceRequests.update(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  }

  updateServiceRequestEmployee(id: number, employeeName: string) {
    this.serviceRequests.update(prev => prev.map(r => r.id === id ? { ...r, assignedEmployeeName: employeeName } : r));
  }

  createSite(data: Partial<SiteProfile>): SiteProfile {
    const controlNo = `SOHEL-SITE-${Math.floor(1000 + Math.random() * 9000)}`;
    const newSite: SiteProfile = {
      id: Date.now(),
      controlNumber: controlNo,
      siteName: data.siteName || 'New Site',
      customerName: data.customerName || '',
      mobileNumber: data.mobileNumber || '',
      location: data.location || '',
      address: data.address || '',
      duration: data.duration || '',
      startDate: new Date().toLocaleDateString('bn-BD'),
      status: 'In Progress',
      remarks: data.remarks || '',
      height: data.height || '',
      span: data.span || '',
      panelFinishing: data.panelFinishing || '',
      imageUrl: data.imageUrl || '',
      materials: (data.materials || []).map(m => ({ ...m }))
    };
    this.sites.update(prev => [newSite, ...prev]);
    return newSite;
  }

  createQuotation(customerName: string): Quotation {
    const newQuote: Quotation = {
      id: Date.now(),
      quotationNo: `QT-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: customerName || 'নতুন গ্রাহক',
      date: new Date().toLocaleDateString('bn-BD'),
      validUntil: '১৫ দিন',
      items: [
        { id: 1, name: 'আইটেম ১', qty: '১', rate: '০' }
      ]
    };
    this.quotations.update(prev => [newQuote, ...prev]);
    return newQuote;
  }

  createTaskList(title: string, items: string[], defaultPriority: 'High' | 'Medium' | 'Low' = 'Medium'): TaskList {
    const newList: TaskList = {
      id: Date.now(),
      title: title || 'নতুন তালিকা',
      items: items.map(text => ({ text, completed: false, priority: defaultPriority })),
      date: new Date().toLocaleDateString('bn-BD')
    };
    this.taskLists.update(prev => [newList, ...prev]);
    return newList;
  }

  deleteTaskList(id: number) {
    this.taskLists.update(prev => prev.filter(t => t.id !== id));
  }

  toggleTaskStatus(listId: number, taskIndex: number) {
    this.taskLists.update(prev => prev.map(list => {
      if (list.id === listId) {
        const newItems = [...list.items];
        newItems[taskIndex] = { ...newItems[taskIndex], completed: !newItems[taskIndex].completed };
        return { ...list, items: newItems };
      }
      return list;
    }));
  }

  setTaskPriority(listId: number, taskIndex: number, priority: 'High' | 'Medium' | 'Low') {
    this.taskLists.update(prev => prev.map(list => {
      if (list.id === listId) {
        const newItems = [...list.items];
        newItems[taskIndex] = { ...newItems[taskIndex], priority };
        return { ...list, items: newItems };
      }
      return list;
    }));
  }

  addMaterialToSite(siteId: number, name: string, qty: string) {
    this.sites.update(prev => prev.map(s => {
      if (s.id === siteId) {
        return {
          ...s,
          materials: [...s.materials, { name, qty, status: 'Pending', stockDeducted: false }]
        };
      }
      return s;
    }));
  }

  updateSiteImage(siteId: number, imageUrl: string) {
    this.sites.update(prev => prev.map(s => s.id === siteId ? { ...s, imageUrl } : s));
  }
}
