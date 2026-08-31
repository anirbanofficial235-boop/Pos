import React from 'react';
import { 
  Coffee, ShoppingBag, Utensils, ChefHat, BarChart2, 
  Settings, Bluetooth, Maximize, Minimize, Lock, 
  ShieldCheck, UserCheck, DollarSign
} from 'lucide-react';
import { OutletSettings, UserSession, Order } from '../types';
import { formatCurrency } from '../lib/formatters';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  currentView: 'pos' | 'running' | 'kds' | 'daily' | 'analytics' | 'menu' | 'settings' | 'billing';
  onChangeView: (view: 'pos' | 'running' | 'kds' | 'daily' | 'analytics' | 'menu' | 'settings' | 'billing') => void;
  settings: OutletSettings;
  session: UserSession;
  orders: Order[];
  billingOrder?: Order | null;
  isBluetoothConnected: boolean;
  connectedDeviceName?: string;
  onOpenBluetoothModal: () => void;
  onLockSession: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onChangeView,
  settings,
  session,
  orders,
  billingOrder,
  isBluetoothConnected,
  connectedDeviceName,
  onOpenBluetoothModal,
  onLockSession,
  isFullscreen,
  onToggleFullscreen
}) => {
  // Live running orders: Unpaid active orders OR settled orders whose food is still preparing
  const activeRunningCount = orders.filter((o) => {
    if (o.status === 'active' || o.status === 'in_kitchen') return true;
    const hasActiveKots = o.kots?.some((k) => k.status === 'pending' || k.status === 'cooking');
    return o.status === 'completed' && hasActiveKots;
  }).length;

  // Active KOT count for kitchen queue
  const activeKdsCount = orders.reduce((count, o) => {
    if (o.status === 'cancelled') return count;
    const pendingCookingKots = o.kots?.filter((k) => k.status === 'pending' || k.status === 'cooking') || [];
    return count + pendingCookingKots.length;
  }, 0);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayRevenue = orders
    .filter((o) => (o.completedAt || o.createdAt).slice(0, 10) === todayStr && o.status === 'completed')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const navItems = [
    { id: 'pos', label: 'POS Ordering', icon: Coffee },
    { id: 'running', label: 'Running Orders', icon: Utensils, badge: activeRunningCount },
    { id: 'kds', label: 'Kitchen KDS', icon: ChefHat, badge: activeKdsCount },
    ...(billingOrder
      ? [{ id: 'billing', label: `Bill #${billingOrder.billNumber}`, icon: DollarSign, isBillingTab: true }]
      : []),
    { id: 'menu', label: 'Menu & Prices', icon: ShoppingBag },
    { id: 'daily', label: 'Daily & EOD', icon: DollarSign },
    { id: 'analytics', label: 'Analytics & Hero Index', icon: BarChart2 },
    { id: 'settings', label: 'Settings', icon: Settings, adminOnly: true }
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-amber-900/10 text-stone-900 select-none shadow-xs">
      {/* Top Bar: Official Brand Logo, Live Revenue & Terminal Controls */}
      <div className="flex items-center justify-between px-3 sm:px-6 py-2.5">
        {/* Left: Outlet Brand with Official Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => onChangeView('pos')}>
          <BrandLogo size="sm" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-brand font-bold text-base sm:text-lg text-stone-900 tracking-wide uppercase">
                {settings.outletName}
              </h1>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                POS
              </span>
            </div>
            <p className="text-[11px] text-stone-500 font-medium hidden sm:block">
              {settings.tagline || 'Cafe & Open Seating Lounge'}
            </p>
          </div>
        </div>

        {/* Center: Live Today's Revenue Badge */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3.5 py-1.5 bg-amber-50/80 border border-amber-200/80 rounded-xl shadow-xs">
            <span className="text-[11px] text-stone-600 font-semibold">Today's Sales:</span>
            <span className="text-xs sm:text-sm font-black text-amber-900 font-mono">
              {formatCurrency(todayRevenue, settings.currencySymbol)}
            </span>
          </div>
        </div>

        {/* Right: Bluetooth Thermal Indicator, Fullscreen, Lock */}
        <div className="flex items-center gap-2">
          {/* Bluetooth Thermal Indicator */}
          <button
            type="button"
            onClick={onOpenBluetoothModal}
            title={isBluetoothConnected ? `Connected: ${connectedDeviceName}` : 'Pair Bluetooth Thermal Printer'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
              isBluetoothConnected
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                : 'bg-stone-50 border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Bluetooth className={`w-3.5 h-3.5 ${isBluetoothConnected ? 'text-emerald-600 animate-pulse' : 'text-stone-400'}`} />
            <span className="hidden md:inline font-medium">
              {isBluetoothConnected ? connectedDeviceName || 'BT Printer' : 'BT Printer'}
            </span>
          </button>

          {/* Fullscreen Mode */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            className="p-2 rounded-xl bg-stone-50 hover:bg-stone-100 text-stone-600 hover:text-stone-900 border border-stone-200 transition"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>

          {/* User Session & Lock */}
          <button
            type="button"
            onClick={onLockSession}
            title="Lock POS Terminal"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 text-xs font-semibold text-amber-950 transition"
          >
            {session.role === 'admin' ? (
              <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
            ) : (
              <UserCheck className="w-3.5 h-3.5 text-amber-700" />
            )}
            <span className="hidden sm:inline">{session.staffName}</span>
            <Lock className="w-3 h-3 text-amber-700" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs Strip */}
      <div className="flex items-center gap-1 px-3 sm:px-6 bg-[#FAF7F2]/80 border-t border-amber-900/10 overflow-x-auto no-scrollbar">
        {navItems.map((item) => {
          if (item.adminOnly && session.role !== 'admin') return null;
          const Icon = item.icon;
          const isActive = currentView === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-all border-b-2 ${
                isActive
                  ? 'border-amber-700 text-amber-900 bg-white shadow-xs font-black'
                  : 'border-transparent text-stone-600 hover:text-stone-900 hover:bg-white/60 font-semibold'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-amber-700' : 'text-stone-400'}`} />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-700 text-white text-[10px] font-black">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
};

