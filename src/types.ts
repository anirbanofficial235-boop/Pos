export type OrderType = 'dine_in' | 'takeaway';

export type OrderStatus = 'active' | 'in_kitchen' | 'ready' | 'served' | 'completed' | 'cancelled';

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'due';

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  imageUrl?: string;
  description?: string;
  shortCode?: string;
  priceHistory?: {
    price: number;
    effectiveFrom: string;
  }[];
}

export interface OrderItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
  isVeg: boolean;
  category: string;
  kotPrinted?: boolean;
}

export interface KOT {
  id: string;
  kotNumber: number;
  orderId: string;
  tableNumber: string;
  orderType: OrderType;
  items: {
    itemId: string;
    name: string;
    quantity: number;
    notes?: string;
    isVeg: boolean;
  }[];
  timestamp: string;
  status: 'pending' | 'cooking' | 'ready' | 'served';
}

export interface Order {
  id: string;
  orderNumber: number;
  billNumber: string; // e.g. 0001, A0001, B0001
  orderType: OrderType;
  tableNumber: string;
  customerName?: string;
  customerPhone?: string;
  items: OrderItem[];
  subtotal: number;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  discountAmount: number;
  serviceChargeRate: number; // default 5%
  serviceChargeAmount: number;
  parcelCharge: number; // applied for takeaway
  taxRate: number; // 0 if not enabled or customer sees service charge
  taxAmount: number;
  totalAmount: number;
  previouslyPaidAmount?: number; // Tracks prior payment settlement when customer adds items after paying
  paymentMethod?: PaymentMethod;
  amountReceived?: number;
  changeReturned?: number;
  status: OrderStatus;
  createdAt: string;
  completedAt?: string;
  kots: KOT[];
  notes?: string;
}

export interface DailyEODReport {
  id: string;
  date: string; // YYYY-MM-DD
  closedAt: string;
  isLocked: boolean; // 🔒 LOCKED EOD - CAN NEVER BE EDITED
  lockedAt?: string;
  lockedBy?: string;
  totalRevenue: number; // Net sales
  totalOrders: number;
  grossSales: number;
  totalDiscounts: number;
  totalServiceCharges: number; // 5% Service Charge
  totalParcelCharges: number;
  totalTaxes: number;
  cashSales: number;
  upiSales: number;
  cardSales: number;
  dueSales: number;
  dineInRevenue: number;
  takeawayRevenue: number;
  topSellingItems: {
    itemId: string;
    name: string;
    quantity: number;
    revenue: number;
  }[];
  categoryBreakdown: {
    category: string;
    revenue: number;
    count: number;
  }[];
  hourlyBreakdown: {
    hour: number;
    revenue: number;
    orders: number;
  }[];
  openedByStaff?: string;
  closedByStaff?: string;
  notes?: string;
}

export interface OutletSettings {
  outletName: string;
  tagline: string;
  address: string;
  phone: string;
  email?: string;
  upiVpa: string; // for dynamic QR code e.g. addabaj@upi
  upiPayeeName: string;
  gstin?: string;
  fssaiNumber?: string;
  currencySymbol: string;
  serviceChargeRate: number; // default 5%
  enableServiceCharge: boolean; // default true (customer sees Service Charge 5%, not GST)
  takeawayParcelCharge: number; // default ₹10
  enableTax: boolean; // optional tax toggle
  taxRate: number;
  billFooterMessage: string;
  printerPaperWidth: '58mm' | '80mm';
  autoPrintKOTOnOrder: boolean;
  autoPrintBillOnSettle: boolean;
  adminPin: string;
  cashierPin: string;
  tableList: string[];
}

export interface UserSession {
  isLoggedIn: boolean;
  role: 'admin' | 'cashier';
  staffName: string;
  loginTime: string;
}

export interface BluetoothDeviceState {
  isConnected: boolean;
  deviceName?: string;
  isConnecting: boolean;
  error?: string;
}

export interface DraftOrderBackup {
  savedAt: string;
  orderType: OrderType;
  tableNumber: string;
  items: OrderItem[];
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
}

