import React, { useState, useMemo } from 'react';
import { 
  History, Search, Printer, Share2, Eye, 
  Clock, ShieldAlert, CheckCircle2, AlertCircle, ArrowLeft, RefreshCw, DollarSign
} from 'lucide-react';
import { Order, OutletSettings } from '../types';
import { formatCurrency, generateWhatsAppBillLink } from '../lib/formatters';
import { StorageService } from '../lib/storage';

interface BillHistoryViewProps {
  orders: Order[];
  settings: OutletSettings;
  onReprintBill: (order: Order) => void;
  onBackToDashboard: () => void;
}

export const BillHistoryView: React.FC<BillHistoryViewProps> = ({
  orders,
  settings,
  onReprintBill,
  onBackToDashboard
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'dine_in' | 'takeaway'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [pruneResult, setPruneResult] = useState<string | null>(null);

  // 24-hour cutoff
  const cutoffTime = useMemo(() => Date.now() - 24 * 60 * 60 * 1000, []);

  // Filter completed orders within last 24h + search
  const recentBills = useMemo(() => {
    return orders
      .filter((o) => o.status === 'completed')
      .filter((o) => {
        const orderTime = new Date(o.completedAt || o.createdAt).getTime();
        return orderTime >= cutoffTime;
      })
      .filter((o) => {
        const matchesSearch = 
          o.billNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          o.tableNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (o.customerName && o.customerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (o.customerPhone && o.customerPhone.includes(searchQuery));
        const matchesType = filterType === 'all' || o.orderType === filterType;
        return matchesSearch && matchesType;
      })
      .sort((a, b) => new Date(b.completedAt || b.createdAt).getTime() - new Date(a.completedAt || a.createdAt).getTime());
  }, [orders, cutoffTime, searchQuery, filterType]);

  const handlePruneStorage = () => {
    const res = StorageService.pruneOldBills24Hours();
    setPruneResult(`Storage optimized: ${res.prunedCount} bills older than 24h pruned. ${res.remainingCount} active/recent retained.`);
    setTimeout(() => setPruneResult(null), 4000);
  };

  const handleShareWhatsApp = (order: Order) => {
    const link = generateWhatsAppBillLink(order, settings, order.customerPhone);
    window.open(link, '_blank');
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      {/* Header with Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="p-2 rounded-xl bg-stone-900 border border-stone-800 hover:bg-stone-800 text-stone-300 transition"
            title="Back to POS Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-stone-100 flex items-center gap-2">
              Bill History
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-semibold border border-blue-500/30">
                24-Hour Storage
              </span>
            </h2>
            <p className="text-xs text-stone-400">Search, view details & reprint bills issued in the last 24 hours</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePruneStorage}
            className="flex items-center gap-1.5 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800 rounded-xl text-xs font-semibold transition"
            title="Clean bills older than 24h"
          >
            <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
            <span>Clean 24h Storage</span>
          </button>
        </div>
      </div>

      {/* Storage Policy Notice Banner */}
      <div className="p-3.5 rounded-2xl bg-stone-900/90 border border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-stone-300">
          <Clock className="w-4 h-4 text-blue-400 shrink-0" />
          <span>
            <strong>Storage Policy:</strong> Detailed bill line-items are stored in local device storage for <strong>24 hours</strong>. Summarized sales remain forever in <strong>Locked EOD Reports</strong>.
          </span>
        </div>
        <div className="font-mono text-stone-400 shrink-0 bg-stone-950 px-2.5 py-1 rounded-lg border border-stone-800">
          {recentBills.length} bills in 24h window
        </div>
      </div>

      {pruneResult && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4" />
          <span>{pruneResult}</span>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Bill # (e.g. 0001, A0001), Table, Customer or Phone..."
            className="w-full pl-9 pr-4 py-2.5 bg-stone-900 border border-stone-800 rounded-xl text-stone-100 placeholder-stone-500 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
              filterType === 'all'
                ? 'bg-amber-500 text-stone-950 shadow'
                : 'bg-stone-900 text-stone-400 border border-stone-800'
            }`}
          >
            All Types
          </button>
          <button
            type="button"
            onClick={() => setFilterType('dine_in')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
              filterType === 'dine_in'
                ? 'bg-amber-500 text-stone-950 shadow'
                : 'bg-stone-900 text-stone-400 border border-stone-800'
            }`}
          >
            Dine-In
          </button>
          <button
            type="button"
            onClick={() => setFilterType('takeaway')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
              filterType === 'takeaway'
                ? 'bg-amber-500 text-stone-950 shadow'
                : 'bg-stone-900 text-stone-400 border border-stone-800'
            }`}
          >
            Takeaway
          </button>
        </div>
      </div>

      {/* Bill List Table */}
      <div className="bg-stone-900/90 border border-stone-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-800 text-stone-400 font-bold bg-stone-950/60 text-[11px]">
                <th className="py-3 px-4">BILL #</th>
                <th className="py-3 px-4">TIME</th>
                <th className="py-3 px-4">TYPE & TABLE</th>
                <th className="py-3 px-4">ITEMS</th>
                <th className="py-3 px-4">PAYMENT</th>
                <th className="py-3 px-4 text-right">TOTAL AMOUNT</th>
                <th className="py-3 px-4 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/60">
              {recentBills.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-500 text-xs">
                    No completed bills found in the last 24 hours matching the criteria.
                  </td>
                </tr>
              ) : (
                recentBills.map((order) => {
                  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

                  return (
                    <tr key={order.id} className="hover:bg-stone-800/40 transition">
                      <td className="py-3 px-4 font-mono font-black text-amber-400">
                        {order.billNumber}
                      </td>
                      <td className="py-3 px-4 text-stone-400 font-mono text-[11px]">
                        {new Date(order.completedAt || order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-stone-200">{order.tableNumber}</div>
                        <span className="text-[10px] text-stone-400 uppercase">{order.orderType}</span>
                      </td>
                      <td className="py-3 px-4 text-stone-300">
                        <div className="truncate max-w-[200px]" title={order.items.map((i) => `${i.name} (${i.quantity})`).join(', ')}>
                          {order.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}
                        </div>
                        <span className="text-[10px] text-stone-500">{itemCount} items</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          order.paymentMethod === 'cash'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/50'
                            : order.paymentMethod === 'upi'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800/50'
                            : 'bg-stone-800 text-stone-300'
                        }`}>
                          {order.paymentMethod || 'Paid'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-black text-emerald-400 font-mono text-sm">
                        {formatCurrency(order.totalAmount, settings.currencySymbol)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 transition"
                            title="View receipt breakdown"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onReprintBill(order)}
                            className="p-1.5 rounded-lg bg-stone-800 hover:bg-amber-500 hover:text-stone-950 text-amber-400 transition"
                            title="Reprint slip on thermal printer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareWhatsApp(order)}
                            className="p-1.5 rounded-lg bg-stone-800 hover:bg-emerald-600 hover:text-white text-emerald-400 transition"
                            title="Send bill on WhatsApp"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bill Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl overflow-hidden text-stone-100 flex flex-col my-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-800 bg-stone-950/60">
              <div>
                <h3 className="font-bold text-sm text-amber-400 font-mono">Bill #{selectedOrder.billNumber}</h3>
                <p className="text-[11px] text-stone-400">
                  {new Date(selectedOrder.completedAt || selectedOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1 text-stone-400 hover:text-stone-100"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex justify-between border-b border-stone-800 pb-2">
                <span className="text-stone-400">Order Type:</span>
                <span className="font-bold uppercase text-stone-200">{selectedOrder.orderType} ({selectedOrder.tableNumber})</span>
              </div>

              {/* Items breakdown */}
              <div className="space-y-2">
                <div className="font-bold text-stone-300 text-[11px] uppercase tracking-wider">Ordered Items</div>
                <div className="space-y-1.5 bg-stone-950 p-3 rounded-xl border border-stone-800">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-stone-200">
                      <div>
                        <span>{item.name}</span>
                        <span className="text-stone-500 font-mono ml-1.5">x{item.quantity}</span>
                        {item.notes && <div className="text-[10px] text-stone-400 italic">Note: {item.notes}</div>}
                      </div>
                      <span className="font-mono">{formatCurrency(item.price * item.quantity, settings.currencySymbol)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Calculation Breakdown */}
              <div className="space-y-1.5 border-t border-stone-800 pt-3">
                <div className="flex justify-between text-stone-400">
                  <span>Subtotal:</span>
                  <span className="font-mono">{formatCurrency(selectedOrder.subtotal, settings.currencySymbol)}</span>
                </div>

                {selectedOrder.serviceChargeAmount > 0 && (
                  <div className="flex justify-between text-stone-400">
                    <span>Service Charge ({selectedOrder.serviceChargeRate}%):</span>
                    <span className="font-mono text-stone-200">+{formatCurrency(selectedOrder.serviceChargeAmount, settings.currencySymbol)}</span>
                  </div>
                )}

                {selectedOrder.parcelCharge > 0 && (
                  <div className="flex justify-between text-stone-400">
                    <span>Parcel Charge (Takeaway):</span>
                    <span className="font-mono text-stone-200">+{formatCurrency(selectedOrder.parcelCharge, settings.currencySymbol)}</span>
                  </div>
                )}

                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-stone-400">
                    <span>Discount:</span>
                    <span className="font-mono text-amber-400">-{formatCurrency(selectedOrder.discountAmount, settings.currencySymbol)}</span>
                  </div>
                )}

                <div className="flex justify-between text-base font-black text-emerald-400 border-t border-stone-800 pt-2">
                  <span>Grand Total:</span>
                  <span className="font-mono">{formatCurrency(selectedOrder.totalAmount, settings.currencySymbol)}</span>
                </div>

                <div className="flex justify-between text-stone-400 pt-1">
                  <span>Payment Method:</span>
                  <span className="font-bold text-stone-200 uppercase">{selectedOrder.paymentMethod || 'PAID'}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-stone-950/80 border-t border-stone-800 flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  onReprintBill(selectedOrder);
                  setSelectedOrder(null);
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 shadow"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Bill Slip
              </button>
              <button
                type="button"
                onClick={() => {
                  handleShareWhatsApp(selectedOrder);
                  setSelectedOrder(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
              >
                <Share2 className="w-3.5 h-3.5" />
                WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
