import React, { useState } from 'react';
import { Utensils, Clock, Plus, Receipt, ShoppingBag, Printer, Package, CheckCircle2, Check, Flame } from 'lucide-react';
import { Order, OutletSettings, KOT } from '../types';
import { formatCurrency } from '../lib/formatters';

interface RunningOrdersViewProps {
  orders: Order[];
  settings: OutletSettings;
  onSelectOrderForBilling: (order: Order) => void;
  onAddItemsToOrder: (order: Order) => void;
  onPrintInterimBill: (order: Order) => void;
  onUpdateKOTStatus?: (orderId: string, kotId: string, newStatus: KOT['status']) => void;
}

export const RunningOrdersView: React.FC<RunningOrdersViewProps> = ({
  orders,
  settings,
  onSelectOrderForBilling,
  onAddItemsToOrder,
  onPrintInterimBill,
  onUpdateKOTStatus
}) => {
  const [filterType, setFilterType] = useState<'all' | 'unpaid' | 'paid_cooking'>('all');

  // Live orders include:
  // 1. Unpaid orders (status 'active' or 'in_kitchen')
  // 2. Paid orders whose kitchen food is still cooking (status 'completed' with active KOTs)
  const allLiveOrders = orders.filter((o) => {
    if (o.status === 'cancelled') return false;
    if (o.status === 'active' || o.status === 'in_kitchen') return true;
    const hasActiveKots = o.kots?.some((k) => k.status === 'pending' || k.status === 'cooking');
    return o.status === 'completed' && hasActiveKots;
  });

  const unpaidCount = allLiveOrders.filter((o) => o.status !== 'completed').length;
  const paidCookingCount = allLiveOrders.filter((o) => o.status === 'completed').length;

  const filteredOrders = allLiveOrders.filter((o) => {
    if (filterType === 'unpaid') return o.status !== 'completed';
    if (filterType === 'paid_cooking') return o.status === 'completed';
    return true;
  });

  const getRunningDuration = (createdAt: string): string => {
    const elapsedMinutes = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
    if (elapsedMinutes < 1) return 'Just started';
    if (elapsedMinutes < 60) return `${elapsedMinutes}m`;
    const hours = Math.floor(elapsedMinutes / 60);
    const mins = elapsedMinutes % 60;
    return `${hours}h ${mins}m`;
  };

  const handleMarkOrderKotsServedOrReady = (order: Order, status: 'ready' | 'served') => {
    if (!onUpdateKOTStatus) return;
    order.kots?.forEach((kot) => {
      if (kot.status === 'pending' || kot.status === 'cooking') {
        onUpdateKOTStatus(order.id, kot.id, status);
      }
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 bg-[#FAF7F2] min-h-[calc(100vh-100px)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-amber-900/10 bg-white p-5 rounded-3xl shadow-xs">
        <div>
          <h2 className="font-brand font-bold text-xl text-stone-900 flex items-center gap-2.5 uppercase tracking-wide">
            Live Orders
            <span className="px-3 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
              {allLiveOrders.length} Active
            </span>
          </h2>
          <p className="text-xs text-stone-500 font-medium mt-0.5">
            Active Dine-In and Takeaway orders. Tracks both unpaid tables and paid food in preparation.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-stone-100 p-1.5 rounded-2xl border border-stone-200">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filterType === 'all'
                ? 'bg-amber-700 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            All ({allLiveOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('unpaid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filterType === 'unpaid'
                ? 'bg-amber-700 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Payment Due ({unpaidCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('paid_cooking')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filterType === 'paid_cooking'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Paid / Cooking ({paidCookingCount})
          </button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-amber-900/10 shadow-xs p-8">
          <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center mx-auto mb-4">
            <Utensils className="w-8 h-8 text-amber-700" />
          </div>
          <h3 className="font-brand font-bold text-lg text-stone-900 uppercase">No Active Orders</h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1 font-medium">
            Start a new order in the POS Ordering screen to create active Dine-In or Takeaway tickets.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredOrders.map((order) => {
            const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
            const isTakeaway = order.orderType === 'takeaway';
            const isPaid = order.status === 'completed';
            const activeKots = order.kots?.filter((k) => k.status === 'pending' || k.status === 'cooking') || [];

            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between bg-white border rounded-3xl p-5 shadow-xs transition-all ${
                  isPaid
                    ? 'border-emerald-200 hover:border-emerald-400'
                    : 'border-amber-900/10 hover:border-amber-400 hover:shadow-md'
                }`}
              >
                {/* Header */}
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-amber-900/10">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-2xl border ${isPaid ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                        {isTakeaway ? (
                          <Package className={`w-4 h-4 ${isPaid ? 'text-emerald-800' : 'text-amber-800'}`} />
                        ) : (
                          <Utensils className={`w-4 h-4 ${isPaid ? 'text-emerald-800' : 'text-amber-800'}`} />
                        )}
                      </div>
                      <div>
                        <h3 className="font-brand font-bold text-stone-900 text-sm uppercase">
                          {isTakeaway ? 'Take Away' : 'Dine In'}
                        </h3>
                        <p className="text-[11px] text-stone-500 font-semibold font-mono">
                          Bill #{order.billNumber}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-xs text-amber-900 font-bold bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      <span>{getRunningDuration(order.createdAt)}</span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="py-2 flex items-center justify-between">
                    {isPaid ? (
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Paid & Cooking ({activeKots.length} KOT)
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300 flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-amber-700" />
                        Payment Pending
                      </span>
                    )}
                  </div>

                  {/* Customer Info */}
                  {order.customerName && (
                    <div className="py-1.5 text-xs text-stone-600 border-b border-amber-900/10 font-medium">
                      Customer: <strong className="text-stone-900">{order.customerName}</strong> {order.customerPhone ? `(${order.customerPhone})` : ''}
                    </div>
                  )}

                  {/* Items Summary */}
                  <div className="py-2.5 space-y-1.5 max-h-36 overflow-y-auto">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs text-stone-700">
                        <span className="truncate pr-2 font-medium">{item.name}</span>
                        <span className="font-bold text-stone-900 shrink-0 font-mono">
                          x{item.quantity} ({formatCurrency(item.price * item.quantity, settings.currencySymbol)})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total & Action Buttons */}
                <div className="pt-3 border-t border-amber-900/10 space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-stone-500 font-semibold">{totalQty} items total</span>
                    <div className="text-right">
                      <span className="text-xs text-stone-500 mr-1 font-semibold">Total:</span>
                      <span className="text-base font-black text-amber-900 font-mono">
                        {formatCurrency(order.totalAmount, settings.currencySymbol)}
                      </span>
                    </div>
                  </div>

                  {isPaid ? (
                    /* Scenario 1 Paid Order: Quick Kitchen Clear Actions & Add Items */
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleMarkOrderKotsServedOrReady(order, 'ready')}
                          className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Mark Ready
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkOrderKotsServedOrReady(order, 'served')}
                          className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold transition shadow-xs"
                        >
                          <Utensils className="w-3.5 h-3.5" />
                          Mark Served
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onAddItemsToOrder(order)}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300 transition shadow-xs"
                          title="Add more dishes to this settled order (Incremental bill)"
                        >
                          <Plus className="w-3.5 h-3.5 text-amber-700" />
                          Add Items
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintInterimBill(order)}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold border border-stone-200 transition shadow-xs"
                        >
                          <Printer className="w-3.5 h-3.5 text-stone-500" />
                          Reprint Bill
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Scenario 2 Unpaid Order: Settle Bill & Checkout */
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onAddItemsToOrder(order)}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold border border-stone-200 transition shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5 text-stone-500" />
                          Add Items
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintInterimBill(order)}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold border border-stone-200 transition shadow-xs"
                        >
                          <Printer className="w-3.5 h-3.5 text-stone-500" />
                          Print Slip
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectOrderForBilling(order)}
                        className="w-full py-2.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95"
                      >
                        <Receipt className="w-4 h-4" />
                        Settle Bill & Checkout
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
