import React, { useState } from 'react';
import { ChefHat, Clock, CheckCircle2, Printer, Flame, Check, Receipt, Utensils, Package, ArrowRight } from 'lucide-react';
import { KOT, Order, OutletSettings } from '../types';
import { formatCurrency } from '../lib/formatters';
import { BluetoothPrinterService } from '../lib/bluetoothPrinter';

interface KDSViewProps {
  orders: Order[];
  settings: OutletSettings;
  isBluetoothConnected: boolean;
  onUpdateKOTStatus: (orderId: string, kotId: string, newStatus: KOT['status']) => void;
  onTriggerKOTPrint: (kot: KOT, mode: 'bluetooth' | 'browser') => void;
  onOpenBillingForOrder?: (order: Order) => void;
  onAddItemsToOrder?: (order: Order) => void;
}

export const KDSView: React.FC<KDSViewProps> = ({
  orders,
  settings,
  isBluetoothConnected,
  onUpdateKOTStatus,
  onTriggerKOTPrint,
  onOpenBillingForOrder,
  onAddItemsToOrder
}) => {
  const [recentlyClearedNotice, setRecentlyClearedNotice] = useState<{ kotNum: number; message: string } | null>(null);

  // Extract all active, un-cleared KOTs (Exclude cancelled orders; show both settled and unsettled until food is marked ready/served)
  const activeKOTs: { kot: KOT; order: Order }[] = [];
  orders.forEach((order) => {
    if (order.status !== 'cancelled') {
      order.kots?.forEach((kot) => {
        // Only show pending and cooking KOTs. Ready/served KOTs are automatically cleared.
        if (kot.status === 'pending' || kot.status === 'cooking') {
          activeKOTs.push({ kot, order });
        }
      });
    }
  });

  // Sort by time: oldest first (FIFO - first order placed is top priority for kitchen)
  activeKOTs.sort((a, b) => new Date(a.kot.timestamp).getTime() - new Date(b.kot.timestamp).getTime());

  const getElapsedTime = (timestamp: string): string => {
    const elapsedMinutes = Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000);
    if (elapsedMinutes < 1) return 'Just now';
    if (elapsedMinutes === 1) return '1 min ago';
    return `${elapsedMinutes} mins ago`;
  };

  const getUrgencyColor = (timestamp: string): string => {
    const elapsedMinutes = Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000);
    if (elapsedMinutes > 15) return 'text-red-700 bg-red-50 border-red-200';
    if (elapsedMinutes > 8) return 'text-amber-800 bg-amber-50 border-amber-200';
    return 'text-emerald-800 bg-emerald-50 border-emerald-200';
  };

  // Scenario 1: Paid Order - Mark ready/served -> cleared from queue
  const handleMarkServedOrReady = (orderId: string, kot: KOT, status: 'ready' | 'served') => {
    setRecentlyClearedNotice({
      kotNum: kot.kotNumber,
      message: `KOT #${kot.kotNumber} marked ${status} & cleared from kitchen queue!`
    });
    setTimeout(() => {
      setRecentlyClearedNotice(null);
    }, 2800);

    onUpdateKOTStatus(orderId, kot.id, status);
  };

  // Scenario 2: Unsettled Order - Mark ready and redirect to Billing window for payment confirmation
  const handleMarkReadyAndRedirectToBill = (order: Order, kot: KOT) => {
    onUpdateKOTStatus(order.id, kot.id, 'ready');
    if (onOpenBillingForOrder) {
      onOpenBillingForOrder(order);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 bg-[#FAF7F2] min-h-[calc(100vh-100px)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-amber-900/10 bg-white p-5 rounded-3xl shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-brand font-bold text-xl text-stone-900 flex items-center gap-2.5 uppercase tracking-wide">
              Kitchen Display (KDS)
              <span className="px-3 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
                {activeKOTs.length} Active Orders
              </span>
            </h2>
            <p className="text-xs text-stone-500 font-medium mt-0.5">
              Live queue for kitchen & barista. KOTs remain active until marked Ready or Served.
            </p>
          </div>
        </div>

        {recentlyClearedNotice && (
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-2xl text-xs font-bold animate-fade-in shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{recentlyClearedNotice.message}</span>
          </div>
        )}
      </div>

      {/* KOT Cards Grid */}
      {activeKOTs.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-amber-900/10 shadow-xs p-8">
          <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-amber-700" />
          </div>
          <h3 className="font-brand font-bold text-lg text-stone-900 uppercase">Kitchen Queue is Clear!</h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1 font-medium">
            All orders have been prepared and served. New orders placed from the POS counter will instantly generate Kitchen Order Tickets (KOT) here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeKOTs.map(({ kot, order }) => {
            const urgencyClass = getUrgencyColor(kot.timestamp);
            const isOrderSettled = order.status === 'completed';
            const isTakeaway = kot.orderType === 'takeaway' || order.orderType === 'takeaway';

            return (
              <div
                key={kot.id}
                className={`flex flex-col justify-between rounded-3xl border bg-white shadow-sm overflow-hidden transition-all ${
                  kot.status === 'cooking'
                    ? 'border-amber-400 ring-2 ring-amber-400/20'
                    : isOrderSettled
                    ? 'border-emerald-200 hover:border-emerald-400'
                    : 'border-amber-900/10 hover:border-amber-400'
                }`}
              >
                {/* Top Strip */}
                <div className="px-4 py-3 bg-stone-50 border-b border-amber-900/10 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-black text-amber-900">#KOT-{kot.kotNumber}</span>
                      <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-200 uppercase flex items-center gap-1">
                        {isTakeaway ? <Package className="w-3 h-3" /> : <Utensils className="w-3 h-3" />}
                        {isTakeaway ? 'Take Away' : 'Dine In'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] text-stone-500 font-semibold font-mono">
                        Bill #{order.billNumber}
                      </span>
                      {isOrderSettled ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300">
                          ✓ Paid ({formatCurrency(order.totalAmount, settings.currencySymbol)})
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold border border-amber-300">
                          ⚠ Unsettled ({formatCurrency(order.totalAmount, settings.currencySymbol)})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={`px-2.5 py-1 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${urgencyClass}`}>
                    <Clock className="w-3.5 h-3.5" />
                    <span>{getElapsedTime(kot.timestamp)}</span>
                  </div>
                </div>

                {/* Items List */}
                <div className="p-4 flex-1 space-y-2.5">
                  {kot.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between p-3 rounded-2xl bg-[#FAF7F2] border border-amber-900/10"
                    >
                      <div className="flex-1 pr-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                          <span className="font-bold text-stone-900 text-sm">{item.name}</span>
                        </div>
                        {item.notes && (
                          <p className="text-xs text-amber-900 font-semibold mt-1 pl-4 flex items-center gap-1 bg-amber-50 p-1 rounded-lg border border-amber-200">
                            <span>Note:</span> {item.notes}
                          </p>
                        )}
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-white text-amber-900 font-black text-sm border border-stone-200 shadow-xs shrink-0">
                        x{item.quantity}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Bottom Actions based on Scenario 1 (Paid) vs Scenario 2 (Unpaid) */}
                <div className="px-4 py-3.5 bg-stone-50 border-t border-amber-900/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    {/* Cooking Stage Switcher */}
                    {kot.status === 'pending' ? (
                      <button
                        type="button"
                        onClick={() => onUpdateKOTStatus(order.id, kot.id, 'cooking')}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold transition border border-amber-300 shadow-xs"
                      >
                        <Flame className="w-3.5 h-3.5 text-amber-700" />
                        Start Cooking
                      </button>
                    ) : (
                      <span className="flex-1 text-center py-2 text-xs font-bold text-amber-800 bg-amber-100/60 rounded-2xl border border-amber-200 flex items-center justify-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-amber-700 animate-bounce" />
                        Cooking in Progress
                      </span>
                    )}

                    {/* Print KOT Button */}
                    <button
                      type="button"
                      onClick={async () => {
                        if (isBluetoothConnected) {
                          const bytes = BluetoothPrinterService.generateKotEscPos(kot, settings);
                          await BluetoothPrinterService.sendRawCommands(bytes);
                        } else {
                          onTriggerKOTPrint(kot, 'browser');
                        }
                      }}
                      title="Print KOT Slip"
                      className="p-2.5 rounded-2xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 transition shadow-xs"
                    >
                      <Printer className="w-4 h-4 text-stone-600" />
                    </button>
                  </div>

                  {/* Main Action Buttons */}
                  {isOrderSettled ? (
                    /* Scenario 1: Paid Order - Simple Clear Actions: Ready or Served */
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleMarkServedOrReady(order.id, kot, 'ready')}
                          className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Ready
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkServedOrReady(order.id, kot, 'served')}
                          className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold transition shadow-xs"
                        >
                          <Utensils className="w-3.5 h-3.5" />
                          Mark Served
                        </button>
                      </div>

                      {onAddItemsToOrder && (
                        <button
                          type="button"
                          onClick={() => onAddItemsToOrder(order)}
                          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-200 transition"
                        >
                          + Add More Dishes to this Order
                        </button>
                      )}
                    </div>
                  ) : (
                    /* Scenario 2: Unpaid Order - Mark Ready redirects to Billing for payment */
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleMarkReadyAndRedirectToBill(order, kot)}
                          className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold transition shadow-xs"
                          title="Mark food ready and open Billing window for payment confirmation"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Ready & Bill
                          <ArrowRight className="w-3 h-3" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleMarkServedOrReady(order.id, kot, 'ready')}
                          className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold transition shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Ready Only
                        </button>
                      </div>

                      {onAddItemsToOrder && (
                        <button
                          type="button"
                          onClick={() => onAddItemsToOrder(order)}
                          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold transition"
                        >
                          + Add More Dishes to this Order
                        </button>
                      )}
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
