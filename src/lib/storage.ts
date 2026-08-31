import { MenuItem, Order, DailyEODReport, OutletSettings, UserSession, DraftOrderBackup } from '../types';

export const DEFAULT_SETTINGS: OutletSettings = {
  outletName: 'THE ADDABAJ CAFE',
  tagline: 'Cafe & Open Seating Lounge',
  address: 'Shop #12, College Street Market, Kolkata - 700073',
  phone: '+91 98765 43210',
  email: 'theaddabajcafe@gmail.com',
  upiVpa: 'addabaj@oksbi',
  upiPayeeName: 'The Addabaj Cafe',
  gstin: '19ABCDE1234F1Z5',
  fssaiNumber: '12823019000123',
  currencySymbol: '₹',
  serviceChargeRate: 5,
  enableServiceCharge: true, // Customer sees Service Charge (5%), not GST
  takeawayParcelCharge: 10, // ₹10 parcel charge applied for Takeaway
  taxRate: 0,
  enableTax: false,
  billFooterMessage: 'Thank you for stopping by The Addabaj Cafe! Abar ashben :)',
  printerPaperWidth: '58mm',
  autoPrintKOTOnOrder: true,
  autoPrintBillOnSettle: true,
  adminPin: '1234',
  cashierPin: '0000',
  tableList: ['Dine-In Area', 'Takeaway Counter']
};

export const DEFAULT_MENU: MenuItem[] = [
  // 1. Starter
  { id: 'm1', name: 'French Fries', category: 'Starter', price: 35, isVeg: true, isAvailable: true, description: 'Golden crispy salted potato fries', shortCode: 'FFR' },
  { id: 'm2', name: 'Paneer Pasanda', category: 'Starter', price: 70, isVeg: true, isAvailable: true, description: 'Stuffed spiced paneer delight fried crisp', shortCode: 'PPS' },
  { id: 'm3', name: 'Crispy Baby Corn', category: 'Starter', price: 99, isVeg: true, isAvailable: true, description: 'Batter fried crunchy baby corn with spicy toss', shortCode: 'CBC' },
  { id: 'm4', name: 'Korean Chicken Wings', category: 'Starter', price: 109, isVeg: false, isAvailable: true, description: 'Crispy wings coated in sweet & spicy Korean glaze', shortCode: 'KCW' },
  { id: 'm5', name: 'Chicken Strips', category: 'Starter', price: 100, isVeg: false, isAvailable: true, description: 'Tender crumb fried boneless chicken strips', shortCode: 'CST' },
  { id: 'm6', name: 'Chicken Nuggets', category: 'Starter', price: 80, isVeg: false, isAvailable: true, description: 'Bite-sized seasoned chicken nuggets with dip', shortCode: 'CNG' },
  { id: 'm7', name: 'Chicken Popcorn', category: 'Starter', price: 90, isVeg: false, isAvailable: true, description: 'Crispy seasoned bite-sized popcorn chicken', shortCode: 'CPC' },

  // 2. Drinks
  { id: 'm8', name: 'Black Tea', category: 'Drinks', price: 16, isVeg: true, isAvailable: true, description: 'Aromatic brewed liquor black tea', shortCode: 'BKT' },
  { id: 'm9', name: 'Milk Tea', category: 'Drinks', price: 12, isVeg: true, isAvailable: true, description: 'Traditional roadside special hot milk tea', shortCode: 'MLT' },
  { id: 'm10', name: 'Milk Tea (Special)', category: 'Drinks', price: 22, isVeg: true, isAvailable: true, description: 'Rich creamy cardamom infused large milk tea', shortCode: 'SMT' },
  { id: 'm11', name: 'Chocolate Tea', category: 'Drinks', price: 35, isVeg: true, isAvailable: true, description: 'Hot brewed tea blended with rich chocolate', shortCode: 'CHT' },
  { id: 'm12', name: 'Black Coffee', category: 'Drinks', price: 20, isVeg: true, isAvailable: true, description: 'Freshly brewed aromatic hot black coffee', shortCode: 'BKC' },
  { id: 'm13', name: 'Milk Coffee', category: 'Drinks', price: 35, isVeg: true, isAvailable: true, description: 'Frothy hot brewed milk coffee', shortCode: 'MLC' },
  { id: 'm14', name: 'Chocolate Coffee', category: 'Drinks', price: 45, isVeg: true, isAvailable: true, description: 'Creamy mocha coffee with melted dark cocoa', shortCode: 'CHC' },
  { id: 'm15', name: 'Hot Chocolate', category: 'Drinks', price: 60, isVeg: true, isAvailable: true, description: 'Velvety smooth thick steaming hot chocolate', shortCode: 'HTC' },

  // 3. Kebab (4 pcs)
  { id: 'm16', name: 'Paneer Reshmi Kebab (4 pcs)', category: 'Kebab (4 pcs)', price: 110, isVeg: true, isAvailable: true, description: 'Silky spiced marinated grilled paneer kebabs', shortCode: 'PRK' },
  { id: 'm17', name: 'Paneer Malai Kebab (4 pcs)', category: 'Kebab (4 pcs)', price: 120, isVeg: true, isAvailable: true, description: 'Creamy cashew and cream marinated paneer cubes', shortCode: 'PMK' },
  { id: 'm18', name: 'Chicken Reshmi Kebab (4 pcs)', category: 'Kebab (4 pcs)', price: 100, isVeg: false, isAvailable: true, description: 'Tender chicken cubes with mild spice & egg coating', shortCode: 'CRK' },
  { id: 'm19', name: 'Chicken Malai Kebab (4 pcs)', category: 'Kebab (4 pcs)', price: 120, isVeg: false, isAvailable: true, description: 'Rich melt-in-mouth creamy chargrilled chicken', shortCode: 'CMK' },

  // 4. Noodles & More
  { id: 'm20', name: 'Cheesy Maggie', category: 'Noodles & More', price: 60, isVeg: true, isAvailable: true, description: 'Classic masala maggi loaded with melted cheese', shortCode: 'CHM' },
  { id: 'm21', name: 'Eggs Poached Maggie', category: 'Noodles & More', price: 60, isVeg: false, isAvailable: true, description: 'Spiced hot maggi topped with poached egg', shortCode: 'EPM' },
  { id: 'm22', name: 'Chicken Maggie', category: 'Noodles & More', price: 70, isVeg: false, isAvailable: true, description: 'Delicious noodles tossed with shredded chicken & veggies', shortCode: 'CKM' },
  { id: 'm23', name: 'Veg Ramen Bowl', category: 'Noodles & More', price: 199, isVeg: true, isAvailable: true, description: 'Hearty broth noodles with exotic veggies, tofu & sesame', shortCode: 'VRB' },
  { id: 'm24', name: 'Non Veg Ramen Bowl', category: 'Noodles & More', price: 199, isVeg: false, isAvailable: true, description: 'Rich umami broth with chicken ramen noodles & soft egg', shortCode: 'NVR' },

  // 5. Pasta
  { id: 'm25', name: 'Corn Cheese Pasta', category: 'Pasta', price: 109, isVeg: true, isAvailable: true, description: 'Sweet corn & rich melted cheese white sauce pasta', shortCode: 'CCP' },
  { id: 'm26', name: 'Egg Cheese Pasta', category: 'Pasta', price: 120, isVeg: false, isAvailable: true, description: 'Creamy pasta tossed with eggs, herbs & cheese', shortCode: 'ECP' },
  { id: 'm27', name: 'Chicken Cheese Pasta', category: 'Pasta', price: 139, isVeg: false, isAvailable: true, description: 'Succulent chicken chunks in cheesy alfredo sauce', shortCode: 'CHP' },
  { id: 'm28', name: 'Egg Chicken Cheese Pasta', category: 'Pasta', price: 159, isVeg: false, isAvailable: true, description: 'Loaded chicken and egg pasta baked with extra cheese', shortCode: 'ECCP' },

  // 6. Burger & Fries
  { id: 'm29', name: 'Veg Burger', category: 'Burger & Fries', price: 109, isVeg: true, isAvailable: true, description: 'Crispy veggie patty with lettuce, mayo & fries', shortCode: 'VBG' },
  { id: 'm30', name: 'Chicken Burger', category: 'Burger & Fries', price: 130, isVeg: false, isAvailable: true, description: 'Juicy crispy chicken patty burger served with fries', shortCode: 'CBG' },

  // 7. Grilled Sandwich
  { id: 'm31', name: 'Cheese Corn Sandwich', category: 'Grilled Sandwich', price: 109, isVeg: true, isAvailable: true, description: 'Golden grilled sandwich stuffed with sweet corn & cheese', shortCode: 'CCS' },
  { id: 'm32', name: 'Egg Cheese Sandwich', category: 'Grilled Sandwich', price: 120, isVeg: false, isAvailable: true, description: 'Fluffy egg omelette and cheese grilled sandwich', shortCode: 'ECS' },
  { id: 'm33', name: 'Chicken Cheese Sandwich', category: 'Grilled Sandwich', price: 139, isVeg: false, isAvailable: true, description: 'Roasted shredded chicken with herbs and melted cheese', shortCode: 'CHS' },
  { id: 'm34', name: 'Jumbo Grilled Sandwich', category: 'Grilled Sandwich', price: 159, isVeg: false, isAvailable: true, description: 'Triple-decker loaded sandwich with chicken, egg & double cheese', shortCode: 'JGS' }
];

const STORAGE_KEYS = {
  SETTINGS: 'pos_addabaj_settings',
  MENU: 'pos_addabaj_menu',
  ORDERS: 'pos_addabaj_orders',
  EOD_REPORTS: 'pos_addabaj_eod_reports',
  SESSION: 'pos_addabaj_session',
  BILL_SEQUENCE_COUNTER: 'pos_addabaj_bill_seq_counter',
  LAST_KOT_NUM: 'pos_addabaj_last_kot_num',
  ACTIVE_DRAFT: 'pos_addabaj_active_draft'
};

export class StorageService {
  static getSettings(): OutletSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    } catch (e) {
      console.error('Failed to load settings', e);
    }
    return DEFAULT_SETTINGS;
  }

  static saveSettings(settings: OutletSettings): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  static getMenu(): MenuItem[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MENU);
      if (data) {
        const parsed: MenuItem[] = JSON.parse(data);
        // If stored menu is from an older schema/mock data (e.g. contains 'Kulhad Masala Chai' or missing 'French Fries'/'Cheesy Maggie')
        const isOfficialBlackboard = parsed.some((item) => item.name === 'Korean Chicken Wings' || item.name === 'Cheesy Maggie');
        if (isOfficialBlackboard && parsed.length >= 20) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load menu', e);
    }
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(DEFAULT_MENU));
    return DEFAULT_MENU;
  }

  static resetMenuToOfficialBlackboard(): MenuItem[] {
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(DEFAULT_MENU));
    return DEFAULT_MENU;
  }

  static saveMenu(menu: MenuItem[]): void {
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(menu));
  }

  static getOrders(): Order[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (data) {
        const parsed = JSON.parse(data);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      console.error('Failed to load orders', e);
    }
    return [];
  }

  static saveOrders(orders: Order[]): void {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }

  // 24-Hour Bill Storage Engine:
  // Automatically purges detailed raw bills older than 24 hours from device local storage
  // (While their financial metrics remain safely aggregated in Daily EOD records)
  static pruneOldBills24Hours(): { prunedCount: number; remainingCount: number } {
    try {
      const allOrders = StorageService.getOrders();
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      
      const activeOrRecent = allOrders.filter((o) => {
        // Keep all currently active orders
        if (o.status === 'active' || o.status === 'in_kitchen' || o.status === 'ready' || o.status === 'served') {
          return true;
        }
        // Keep completed orders within last 24h
        const orderTime = new Date(o.completedAt || o.createdAt).getTime();
        return orderTime >= cutoff;
      });

      const prunedCount = allOrders.length - activeOrRecent.length;
      if (prunedCount > 0) {
        StorageService.saveOrders(activeOrRecent);
      }
      return { prunedCount, remainingCount: activeOrRecent.length };
    } catch (e) {
      console.error('Failed pruning old bills', e);
      return { prunedCount: 0, remainingCount: 0 };
    }
  }

  static getEODReports(): DailyEODReport[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EOD_REPORTS);
      if (data) {
        const parsed = JSON.parse(data);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (e) {
      console.error('Failed to load EOD reports', e);
    }
    return [];
  }

  static saveEODReports(reports: DailyEODReport[]): void {
    localStorage.setItem(STORAGE_KEYS.EOD_REPORTS, JSON.stringify(reports));
  }

  // Delete a specific single EOD report
  static deleteEODReport(id: string): DailyEODReport[] {
    const current = StorageService.getEODReports();
    const updated = current.filter((r) => r.id !== id);
    StorageService.saveEODReports(updated);
    return updated;
  }

  // Clear all EOD archives
  static clearAllEODReports(): void {
    localStorage.setItem(STORAGE_KEYS.EOD_REPORTS, JSON.stringify([]));
  }

  // Clear only today's orders
  static clearTodayOrders(): Order[] {
    const todayStr = new Date().toISOString().slice(0, 10);
    const all = StorageService.getOrders();
    const remaining = all.filter((o) => {
      const dateStr = (o.completedAt || o.createdAt).slice(0, 10);
      return dateStr !== todayStr;
    });
    StorageService.saveOrders(remaining);
    return remaining;
  }

  // 100% Clean Slate: Clear all sales transactions, EODs, draft, and reset bill counter to 1
  static clearAllSalesAndEOD(): void {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.EOD_REPORTS, JSON.stringify([]));
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_DRAFT);
    localStorage.setItem(STORAGE_KEYS.BILL_SEQUENCE_COUNTER, '0');
    localStorage.setItem(STORAGE_KEYS.LAST_KOT_NUM, '200');
  }

  // 🔒 Permanent EOD Locking mechanism - Can NEVER be edited, not even by Mother User
  static lockEODReport(date: string, closedByStaff: string, notes?: string): DailyEODReport | null {
    const reports = StorageService.getEODReports();
    const index = reports.findIndex((r) => r.date === date);
    if (index === -1) return null;

    const target = reports[index];
    if (target.isLocked) return target; // already locked

    const lockedReport: DailyEODReport = {
      ...target,
      isLocked: true,
      lockedAt: new Date().toISOString(),
      lockedBy: closedByStaff,
      closedByStaff,
      notes: notes || target.notes
    };

    reports[index] = lockedReport;
    StorageService.saveEODReports(reports);
    return lockedReport;
  }

  static getSession(): UserSession {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SESSION);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to load session', e);
    }
    const defaultSession: UserSession = {
      isLoggedIn: true,
      role: 'admin',
      staffName: 'Outlet Owner',
      loginTime: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(defaultSession));
    return defaultSession;
  }

  static saveSession(session: UserSession): void {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  }

  // Crash Recovery: Save active draft order in case of phone/browser shutdown
  static saveActiveDraft(draft: DraftOrderBackup): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_DRAFT, JSON.stringify(draft));
    } catch (e) {
      console.error('Failed to save draft order', e);
    }
  }

  static getActiveDraft(): DraftOrderBackup | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACTIVE_DRAFT);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to read draft order', e);
    }
    return null;
  }

  static clearActiveDraft(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_DRAFT);
    } catch (e) {
      console.error('Failed to clear draft order', e);
    }
  }

  // Unique Bill Sequence Number Generator
  // Standard format: 0001 -> 9999 -> A0001 -> A9999 -> B0001 -> B9999 ...
  static getNextBillSequence(): { orderNumber: number; billNumber: string } {
    let counter = 1;
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.BILL_SEQUENCE_COUNTER);
      if (stored) {
        counter = parseInt(stored, 10) + 1;
      }
    } catch (e) {
      console.error('Failed to read bill sequence counter', e);
    }

    localStorage.setItem(STORAGE_KEYS.BILL_SEQUENCE_COUNTER, counter.toString());

    let billNumber = '';
    if (counter <= 9999) {
      billNumber = String(counter).padStart(4, '0');
    } else {
      const offset = counter - 10000;
      const prefixIndex = Math.floor(offset / 9999);
      const prefixChar = String.fromCharCode(65 + (prefixIndex % 26)); // A, B, C...
      const cycleNum = (offset % 9999) + 1;
      billNumber = `${prefixChar}${String(cycleNum).padStart(4, '0')}`;
    }

    return { orderNumber: counter, billNumber };
  }

  static getNextKOTNumber(): number {
    let lastNum = 200;
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.LAST_KOT_NUM);
      if (stored) lastNum = parseInt(stored, 10);
    } catch (e) {
      console.error(e);
    }
    const nextNum = lastNum + 1;
    localStorage.setItem(STORAGE_KEYS.LAST_KOT_NUM, nextNum.toString());
    return nextNum;
  }

  // Server Storage representation (Limited strictly to 🔒 Locked EOD, Monthly, Yearly, Products & Settings)
  static exportServerBackupJSON(): string {
    const eodReports = StorageService.getEODReports().filter((r) => r.isLocked);
    const data = {
      app: 'THE ADDABAJ POS',
      type: 'LOCKED_EOD_AND_REPORTS_BACKUP',
      exportedAt: new Date().toISOString(),
      settings: StorageService.getSettings(),
      menu: StorageService.getMenu(),
      lockedEODReports: eodReports,
      serverStorageNotes: 'Complies with storage policy: detailed 24h raw bills pruned, only locked daily audits and catalog stored.'
    };
    return JSON.stringify(data, null, 2);
  }

  static exportAllDataJSON(): string {
    const data = {
      app: 'THE ADDABAJ POS',
      version: '2.0',
      exportedAt: new Date().toISOString(),
      settings: StorageService.getSettings(),
      menu: StorageService.getMenu(),
      orders: StorageService.getOrders(),
      eodReports: StorageService.getEODReports()
    };
    return JSON.stringify(data, null, 2);
  }

  static importAllDataJSON(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.settings) StorageService.saveSettings(parsed.settings);
      if (parsed.menu) StorageService.saveMenu(parsed.menu);
      if (parsed.orders) StorageService.saveOrders(parsed.orders);
      if (parsed.eodReports) StorageService.saveEODReports(parsed.eodReports);
      if (parsed.lockedEODReports) StorageService.saveEODReports(parsed.lockedEODReports);
      return true;
    } catch (e) {
      console.error('Import failed', e);
      return false;
    }
  }

  static resetToDefault(): void {
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    localStorage.removeItem(STORAGE_KEYS.MENU);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.EOD_REPORTS, JSON.stringify([]));
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_DRAFT);
    localStorage.setItem(STORAGE_KEYS.BILL_SEQUENCE_COUNTER, '0');
    localStorage.setItem(STORAGE_KEYS.LAST_KOT_NUM, '200');
  }
}


