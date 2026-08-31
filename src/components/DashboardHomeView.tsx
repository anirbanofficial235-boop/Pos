import React from 'react';
import { 
  PlusCircle, DollarSign, ShoppingBag, History, 
  BarChart3, UtensilsCrossed, Settings, Sparkles, 
  ShieldCheck, ArrowUpRight, ChefHat, CheckCircle2, Clock, Smartphone
} from 'lucide-react';
import { Order, DailyEODReport, OutletSettings, MenuItem } from '../types';
import { formatCurrency } from '../lib/formatters';

interface DashboardHomeViewProps {
  orders: Order[];
  eodReports: DailyEODReport[];
  menu: MenuItem[];
  settings: OutletSettings;
  onNavigate: (view: 'dashboard' | 'pos' | 'running' | 'bill_history' | 'kds' | 'daily_sales' | 'analytics' | 'menu' | 'settings') => void;
  onStartNewOrder: () => void;
  activeOrderCount: number;
}

export const DashboardHomeView: React.FC<DashboardHomeViewProps> = ({
  orders,
  eodReports,
  menu,
  settings,
  onNavigate,
  onStartNewOrder,
  activeOrderCount
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  
  // Today's completed orders
  const todayCompletedOrders = orders.filter(
    (o) => o.status === 'completed' && (o.completedAt || o.createdAt).slice(0, 10) === todayStr
  );

  const todaySalesAmount = todayCompletedOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const todayCashAmount = todayCompletedOrders.filter((o) => o.paymentMethod === 'cash').reduce((sum, o) => sum + o.totalAmount, 0);
  const todayUpiAmount = todayCompletedOrders.filter((o) => o.paymentMethod === 'upi').reduce((sum, o) => sum + o.totalAmount, 0);
  const todayTotalOrdersCount = orders.filter((o) => (o.completedAt || o.createdAt).slice(0, 10) === todayStr).length;

  const availableProductsCount = menu.filter((m) => m.isAvailable).length;

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-5">
      {/* Brand Header Banner */}
      <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 text-center relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-amber-600/5 rounded-full blur-3xl pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-semibold mb-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Private • Single User • Offline First</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-stone-100 uppercase">
          {settings.outletName}
        </h1>
        <p className="text-xs sm:text-sm text-stone-400 mt-1">
          {settings.tagline || 'Private Outlet POS System'}
        </p>

        {/* Big Hero + NEW ORDER Button */}
        <div className="mt-6">
          <button
            id="dashboard-new-order-btn"
            type="button"
            onClick={onStartNewOrder}
            className="w-full py-4 sm:py-5 px-6 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-stone-950 font-black text-base sm:text-lg tracking-wide flex items-center justify-center gap-3 shadow-xl shadow-amber-500/20 transition duration-150 cursor-pointer"
          >
            <PlusCircle className="w-6 h-6 stroke-[2.5]" />
            <span>+ NEW ORDER</span>
          </button>
          
          {activeOrderCount > 0 && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <button
                type="button"
                onClick={() => onNavigate('running')}
                className="text-amber-400 hover:text-amber-300 font-semibold underline underline-offset-2"
              >
                {activeOrderCount} Active / In-Kitchen Order{activeOrderCount > 1 ? 's' : ''} in Progress →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main POS Dashboard Grid (Matching the ASCII Layout Spec) */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
        {/* 1. TODAY SALES */}
        <div 
          id="dash-tile-sales"
          onClick={() => onNavigate('daily_sales')}
          className="bg-stone-900/90 hover:bg-stone-900 border border-stone-800 hover:border-amber-500/40 p-4 sm:p-5 rounded-2xl cursor-pointer transition shadow-lg group relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-300">Today Sales</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-tight">
              {formatCurrency(todaySalesAmount, settings.currencySymbol)}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-stone-400 mt-2 font-mono">
              <span className="text-stone-300">Cash: {formatCurrency(todayCashAmount, settings.currencySymbol)}</span>
              <span>•</span>
              <span className="text-amber-400">UPI: {formatCurrency(todayUpiAmount, settings.currencySymbol)}</span>
            </div>
          </div>
        </div>

        {/* 2. TODAY ORDERS */}
        <div 
          id="dash-tile-orders"
          onClick={() => onNavigate('running')}
          className="bg-stone-900/90 hover:bg-stone-900 border border-stone-800 hover:border-amber-500/40 p-4 sm:p-5 rounded-2xl cursor-pointer transition shadow-lg group relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-300">Today Orders</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 group-hover:scale-110 transition">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-stone-100 font-mono tracking-tight">
              {todayTotalOrdersCount} <span className="text-xs font-normal text-stone-400">orders</span>
            </div>
            <div className="text-[11px] text-stone-400 mt-2 flex items-center gap-1.5">
              <span className="text-emerald-400 font-semibold">{todayCompletedOrders.length} completed</span>
              {activeOrderCount > 0 && (
                <>
                  <span>•</span>
                  <span className="text-amber-400 font-semibold">{activeOrderCount} live</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 3. BILL HISTORY (24-Hour Retention Engine) */}
        <div 
          id="dash-tile-bill-history"
          onClick={() => onNavigate('bill_history')}
          className="bg-stone-900/90 hover:bg-stone-900 border border-stone-800 hover:border-amber-500/40 p-4 sm:p-5 rounded-2xl cursor-pointer transition shadow-lg group relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-300">Bill History</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 group-hover:scale-110 transition">
              <History className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold text-stone-200">
              Recent Bills
            </div>
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-950 text-stone-400 text-[10px] font-medium border border-stone-800 mt-2">
              <Clock className="w-3 h-3 text-blue-400" />
              <span>24-Hour Local Storage</span>
            </div>
          </div>
        </div>

        {/* 4. REPORTS (Daily EOD, Monthly & Yearly Analytics) */}
        <div 
          id="dash-tile-reports"
          onClick={() => onNavigate('daily_sales')}
          className="bg-stone-900/90 hover:bg-stone-900 border border-stone-800 hover:border-amber-500/40 p-4 sm:p-5 rounded-2xl cursor-pointer transition shadow-lg group relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-300">Reports</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold text-stone-200">
              EOD & Analytics
            </div>
            <div className="flex items-center gap-2 text-[11px] text-purple-400 mt-2 font-medium">
              <span>🔒 Locked Audits & Hero</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* 5. PRODUCTS (Mother User Catalog Management) */}
        <div 
          id="dash-tile-products"
          onClick={() => onNavigate('menu')}
          className="bg-stone-900/90 hover:bg-stone-900 border border-stone-800 hover:border-amber-500/40 p-4 sm:p-5 rounded-2xl cursor-pointer transition shadow-lg group relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-300">Products</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 group-hover:scale-110 transition">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold text-stone-200">
              Menu & Rates
            </div>
            <div className="text-[11px] text-stone-400 mt-2">
              <span className="text-amber-400 font-semibold">{availableProductsCount}</span> / {menu.length} Available in Menu
            </div>
          </div>
        </div>

        {/* 6. SETTINGS (UPI, Printer, Security & Backup) */}
        <div 
          id="dash-tile-settings"
          onClick={() => onNavigate('settings')}
          className="bg-stone-900/90 hover:bg-stone-900 border border-stone-800 hover:border-amber-500/40 p-4 sm:p-5 rounded-2xl cursor-pointer transition shadow-lg group relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-300">Settings</span>
            <div className="p-2 rounded-xl bg-stone-800 text-stone-300 group-hover:scale-110 transition">
              <Settings className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold text-stone-200">
              Outlet Config
            </div>
            <div className="text-[11px] text-stone-400 mt-2">
              UPI, 5% Charge, PIN & Backup
            </div>
          </div>
        </div>
      </div>

      {/* Quick Kitchen Display Tile */}
      <div className="bg-stone-900/70 border border-stone-800 rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <ChefHat className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-stone-200">Kitchen KOT Live Screen</h3>
            <p className="text-[11px] text-stone-400">View cooking queue & mark food served</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('kds')}
          className="px-3.5 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold border border-stone-700 transition"
        >
          Open KDS →
        </button>
      </div>
    </div>
  );
};
