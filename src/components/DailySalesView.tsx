import React, { useState } from 'react';
import { 
  DollarSign, ShoppingCart, Percent, Printer, 
  Calendar, Clock, ShieldCheck, FileText
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { Order, DailyEODReport, OutletSettings } from '../types';
import { formatCurrency } from '../lib/formatters';
import { BluetoothPrinterService } from '../lib/bluetoothPrinter';

interface DailySalesViewProps {
  orders: Order[];
  eodReports: DailyEODReport[];
  settings: OutletSettings;
  isBluetoothConnected: boolean;
  onGenerateEOD: (report: DailyEODReport) => void;
  onTriggerEODPrint: (report: DailyEODReport, mode: 'bluetooth' | 'browser') => void;
}

export const DailySalesView: React.FC<DailySalesViewProps> = ({
  orders,
  eodReports,
  settings,
  isBluetoothConnected,
  onGenerateEOD,
  onTriggerEODPrint
}) => {
  const [activeTab, setActiveTab] = useState<'today' | 'history'>('today');
  const [selectedReportModal, setSelectedReportModal] = useState<DailyEODReport | null>(null);
  const [eodNotes, setEodNotes] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);

  // Filter today's completed orders
  const todayOrders = orders.filter((o) => {
    const orderDate = (o.completedAt || o.createdAt).slice(0, 10);
    return orderDate === todayStr && o.status === 'completed';
  });

  // Calculate Realtime Today Metrics
  const grossSales = todayOrders.reduce((sum, o) => sum + o.subtotal, 0);
  const totalDiscounts = todayOrders.reduce((sum, o) => sum + (o.discountAmount || 0), 0);
  const totalTaxes = todayOrders.reduce((sum, o) => sum + (o.taxAmount || 0), 0);
  const netRevenue = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = todayOrders.length;
  const aov = totalOrders > 0 ? Math.round(netRevenue / totalOrders) : 0;

  const cashSales = todayOrders
    .filter((o) => o.paymentMethod === 'cash')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const upiSales = todayOrders
    .filter((o) => o.paymentMethod === 'upi')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const cardSales = todayOrders
    .filter((o) => o.paymentMethod === 'card')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const dueSales = todayOrders
    .filter((o) => o.paymentMethod === 'due')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  // Hourly Breakdown Calculation
  const hourlyDataMap: { [hour: number]: { revenue: number; orders: number } } = {};
  for (let h = 8; h <= 23; h++) {
    hourlyDataMap[h] = { revenue: 0, orders: 0 };
  }
  todayOrders.forEach((o) => {
    const hour = new Date(o.completedAt || o.createdAt).getHours();
    if (hourlyDataMap[hour]) {
      hourlyDataMap[hour].revenue += o.totalAmount;
      hourlyDataMap[hour].orders += 1;
    }
  });
  const hourlyChartData = Object.keys(hourlyDataMap).map((h) => ({
    hour: `${parseInt(h, 10) > 12 ? parseInt(h, 10) - 12 : h}${parseInt(h, 10) >= 12 ? 'pm' : 'am'}`,
    revenue: hourlyDataMap[parseInt(h, 10)].revenue,
    orders: hourlyDataMap[parseInt(h, 10)].orders
  }));

  // Top Items for Today
  const itemMap: { [id: string]: { name: string; quantity: number; revenue: number } } = {};
  todayOrders.forEach((o) => {
    o.items.forEach((item) => {
      if (!itemMap[item.itemId]) {
        itemMap[item.itemId] = { name: item.name, quantity: 0, revenue: 0 };
      }
      itemMap[item.itemId].quantity += item.quantity;
      itemMap[item.itemId].revenue += item.price * item.quantity;
    });
  });
  const topItems = Object.values(itemMap).sort((a, b) => b.revenue - a.revenue);

  const handleCreateEODReport = () => {
    const report: DailyEODReport = {
      id: `eod-${todayStr}-${Date.now()}`,
      date: todayStr,
      closedAt: new Date().toISOString(),
      isLocked: true,
      lockedAt: new Date().toISOString(),
      totalRevenue: netRevenue,
      grossSales,
      totalDiscounts,
      totalServiceCharges: todayOrders.reduce((sum, o) => sum + (o.serviceChargeAmount || 0), 0),
      totalParcelCharges: todayOrders.reduce((sum, o) => sum + (o.parcelCharge || 0), 0),
      totalTaxes,
      totalOrders,
      cashSales,
      upiSales,
      cardSales,
      dueSales,
      dineInRevenue: todayOrders.filter((o) => o.orderType === 'dine_in').reduce((s, o) => s + o.totalAmount, 0),
      takeawayRevenue: todayOrders.filter((o) => o.orderType === 'takeaway').reduce((s, o) => s + o.totalAmount, 0),
      topSellingItems: topItems.map((i) => ({ itemId: i.name, name: i.name, quantity: i.quantity, revenue: i.revenue })),
      categoryBreakdown: [],
      hourlyBreakdown: Object.keys(hourlyDataMap).map((h) => ({
        hour: parseInt(h, 10),
        revenue: hourlyDataMap[parseInt(h, 10)].revenue,
        orders: hourlyDataMap[parseInt(h, 10)].orders
      })),
      notes: eodNotes.trim() || undefined
    };

    onGenerateEOD(report);
    setSelectedReportModal(report);
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 bg-[#FAF7F2] min-h-[calc(100vh-100px)]">
      {/* Top Header & Tab Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-amber-900/10 bg-white p-5 rounded-3xl shadow-xs">
        <div>
          <h2 className="font-brand font-bold text-xl text-stone-900 flex items-center gap-2.5 uppercase tracking-wide">
            Daily Sales & EOD Reports
            <span className="px-3 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
              Live Tracker
            </span>
          </h2>
          <p className="text-xs text-stone-500 font-medium mt-0.5">Real-time cumulative sales metrics, cash audit & Z-Reports</p>
        </div>

        <div className="flex items-center bg-stone-100 border border-stone-200 rounded-2xl p-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'today' ? 'bg-amber-700 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Today's Cumulative Sales
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'history' ? 'bg-amber-700 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            EOD Archives ({eodReports.length})
          </button>
        </div>
      </div>

      {activeTab === 'today' ? (
        <div className="space-y-6">
          {/* Top Key Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-amber-900/10 p-5 rounded-3xl shadow-xs">
              <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-1">
                <span>Net Daily Revenue</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-amber-900 font-mono">
                {formatCurrency(netRevenue, settings.currencySymbol)}
              </div>
              <div className="text-[11px] text-stone-400 mt-1">Gross: {formatCurrency(grossSales, settings.currencySymbol)}</div>
            </div>

            <div className="bg-white border border-amber-900/10 p-5 rounded-3xl shadow-xs">
              <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-1">
                <span>Total Orders Settled</span>
                <ShoppingCart className="w-4 h-4 text-amber-700" />
              </div>
              <div className="text-2xl font-black text-stone-900 font-mono">{totalOrders}</div>
              <div className="text-[11px] text-stone-400 mt-1">Avg Order: {formatCurrency(aov, settings.currencySymbol)}</div>
            </div>

            <div className="bg-white border border-amber-900/10 p-5 rounded-3xl shadow-xs">
              <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-1">
                <span>Total Discounts</span>
                <Percent className="w-4 h-4 text-red-600" />
              </div>
              <div className="text-2xl font-black text-stone-900 font-mono">
                {formatCurrency(totalDiscounts, settings.currencySymbol)}
              </div>
              <div className="text-[11px] text-stone-400 mt-1">Promotional offsets</div>
            </div>

            <div className="bg-white border border-amber-900/10 p-5 rounded-3xl shadow-xs">
              <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-1">
                <span>GST Tax Collected</span>
                <FileText className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-stone-900 font-mono">
                {formatCurrency(totalTaxes, settings.currencySymbol)}
              </div>
              <div className="text-[11px] text-stone-400 mt-1">Tax: {settings.enableTax ? `${settings.taxRate}%` : 'Disabled'}</div>
            </div>
          </div>

          {/* Payment Method Distribution */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-amber-900/10 shadow-xs">
              <span className="text-xs text-stone-500 font-semibold">Cash in Drawer</span>
              <div className="text-lg font-black text-stone-900 font-mono mt-0.5">
                {formatCurrency(cashSales, settings.currencySymbol)}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-900/10 shadow-xs">
              <span className="text-xs text-stone-500 font-semibold">UPI / QR Digital</span>
              <div className="text-lg font-black text-emerald-800 font-mono mt-0.5">
                {formatCurrency(upiSales, settings.currencySymbol)}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-900/10 shadow-xs">
              <span className="text-xs text-stone-500 font-semibold">Card / POS</span>
              <div className="text-lg font-black text-stone-900 font-mono mt-0.5">
                {formatCurrency(cardSales, settings.currencySymbol)}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-amber-900/10 shadow-xs">
              <span className="text-xs text-stone-500 font-semibold">Due / Credit Tabs</span>
              <div className="text-lg font-black text-amber-900 font-mono mt-0.5">
                {formatCurrency(dueSales, settings.currencySymbol)}
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Hourly Sales Rush Graph */}
            <div className="lg:col-span-8 bg-white border border-amber-900/10 p-6 rounded-3xl space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-brand font-bold text-sm text-stone-900 uppercase">Hourly Rush & Peak Sales Trend</h3>
                  <p className="text-xs text-stone-500 font-medium">Order density throughout the day</p>
                </div>
                <Clock className="w-4 h-4 text-amber-700" />
              </div>
              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyChartData}>
                    <XAxis dataKey="hour" stroke="#a8a29e" fontSize={11} />
                    <YAxis stroke="#a8a29e" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e7e5e4', borderRadius: '16px', fontSize: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(val: any) => [formatCurrency(Number(val), settings.currencySymbol), 'Sales']}
                    />
                    <Bar dataKey="revenue" fill="#b45309" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Selling Items */}
            <div className="lg:col-span-4 bg-white border border-amber-900/10 p-6 rounded-3xl space-y-3 flex flex-col justify-between shadow-xs">
              <div>
                <h3 className="font-brand font-bold text-sm text-stone-900 uppercase">Today's Top Sellers</h3>
                <p className="text-xs text-stone-500 font-medium">Ranked by volume</p>
                <div className="space-y-2 mt-3 max-h-52 overflow-y-auto">
                  {topItems.length === 0 ? (
                    <p className="text-xs text-stone-400 py-6 text-center">No items sold yet today</p>
                  ) : (
                    topItems.slice(0, 6).map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs py-1.5 border-b border-stone-100">
                        <div className="flex items-center gap-2 truncate pr-2">
                          <span className="w-4 text-center font-bold text-amber-800">{idx + 1}.</span>
                          <span className="text-stone-900 font-medium truncate">{item.name}</span>
                        </div>
                        <span className="font-bold text-stone-900 shrink-0 font-mono">
                          {item.quantity}x ({formatCurrency(item.revenue, settings.currencySymbol)})
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* End of Day Z-Report Trigger */}
              <div className="pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={handleCreateEODReport}
                  className="w-full py-3 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Generate End of Day (Z-Report)
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Historical EOD Reports Archive */
        <div className="space-y-4">
          {eodReports.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-amber-900/10 shadow-xs max-w-lg mx-auto space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-800">
                <FileText className="w-7 h-7" />
              </div>
              <h3 className="font-brand font-bold text-stone-900 text-base uppercase">
                Not Sufficient Data Available
              </h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                No past End-of-Day (Z-Reports) have been saved yet. Switch to the <strong>Today's Live Sales</strong> tab to close daily registers and archive reports here based only on verified sales.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('today')}
                className="mt-2 px-5 py-2 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs transition"
              >
                Go to Today's Live Sales
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {eodReports.map((report) => (
                <div
                  key={report.id}
                  className="bg-white border border-amber-900/10 hover:border-amber-400 rounded-3xl p-5 space-y-3 transition shadow-xs"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-amber-700" />
                      <span className="font-bold text-sm text-stone-900">{report.date}</span>
                    </div>
                    <span className="text-[11px] text-stone-400 font-medium">
                      {new Date(report.closedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-stone-500">Total Orders:</span>
                      <span className="font-bold text-stone-900">{report.totalOrders}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Net Sales:</span>
                      <span className="font-bold text-amber-900 font-mono">
                        {formatCurrency(report.totalRevenue, settings.currencySymbol)}
                      </span>
                    </div>
                    <div className="flex justify-between text-stone-500 text-[11px]">
                      <span>Cash: {formatCurrency(report.cashSales, settings.currencySymbol)}</span>
                      <span>UPI: {formatCurrency(report.upiSales, settings.currencySymbol)}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedReportModal(report)}
                      className="flex-1 py-2 rounded-xl bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-bold transition border border-stone-200"
                    >
                      View Breakdown
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (isBluetoothConnected) {
                          const bytes = BluetoothPrinterService.generateEodEscPos(report, settings);
                          await BluetoothPrinterService.sendRawCommands(bytes);
                        } else {
                          onTriggerEODPrint(report, 'browser');
                        }
                      }}
                      title="Print Thermal Z-Report"
                      className="p-2 rounded-xl bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 transition"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EOD Report View / Print Modal */}
      {selectedReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white border border-amber-900/15 rounded-3xl shadow-2xl overflow-hidden text-stone-900 flex flex-col my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-amber-900/10 bg-[#FAF7F2]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-800" />
                <h3 className="font-brand font-bold text-sm uppercase text-stone-900">End of Day (EOD) Z-Report</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReportModal(null)}
                className="p-1.5 text-stone-400 hover:text-stone-800 rounded-xl"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-amber-900/10 space-y-1.5">
                <div className="flex justify-between text-stone-600">
                  <span>Report Date:</span>
                  <span className="font-bold text-stone-900">{selectedReportModal.date}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Closed Timestamp:</span>
                  <span className="font-medium">{new Date(selectedReportModal.closedAt).toLocaleString()}</span>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="space-y-2">
                <div className="flex justify-between text-stone-600">
                  <span>Total Settled Orders:</span>
                  <span className="font-bold text-stone-900">{selectedReportModal.totalOrders}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Gross Sales:</span>
                  <span className="font-mono font-bold text-stone-800">{formatCurrency(selectedReportModal.grossSales, settings.currencySymbol)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Total Discounts:</span>
                  <span className="font-mono font-bold">-{formatCurrency(selectedReportModal.totalDiscounts, settings.currencySymbol)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>GST Taxes:</span>
                  <span className="font-mono font-bold">+{formatCurrency(selectedReportModal.totalTaxes, settings.currencySymbol)}</span>
                </div>
                <div className="flex justify-between text-stone-900 font-black text-sm border-t border-stone-200 pt-2">
                  <span className="font-brand uppercase">Net Revenue:</span>
                  <span className="text-amber-900 font-mono text-base">
                    {formatCurrency(selectedReportModal.totalRevenue, settings.currencySymbol)}
                  </span>
                </div>
              </div>

              {/* Payment Split */}
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-amber-900/10 space-y-1.5">
                <div className="font-bold text-stone-700 uppercase text-[10px] tracking-wider mb-1 font-brand">Cash Drawer Audit</div>
                <div className="flex justify-between text-stone-600">
                  <span>Cash:</span>
                  <span className="font-bold text-stone-900 font-mono">{formatCurrency(selectedReportModal.cashSales, settings.currencySymbol)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>UPI / QR:</span>
                  <span className="font-bold text-emerald-800 font-mono">{formatCurrency(selectedReportModal.upiSales, settings.currencySymbol)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Card:</span>
                  <span className="font-bold text-stone-900 font-mono">{formatCurrency(selectedReportModal.cardSales, settings.currencySymbol)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-stone-50 border-t border-stone-200 flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (isBluetoothConnected) {
                    const bytes = BluetoothPrinterService.generateEodEscPos(selectedReportModal, settings);
                    await BluetoothPrinterService.sendRawCommands(bytes);
                  } else {
                    onTriggerEODPrint(selectedReportModal, 'browser');
                  }
                }}
                className="flex-1 py-3 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs"
              >
                <Printer className="w-4 h-4" />
                Print Thermal Z-Report
              </button>
              <button
                type="button"
                onClick={() => setSelectedReportModal(null)}
                className="px-5 py-3 rounded-2xl bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
