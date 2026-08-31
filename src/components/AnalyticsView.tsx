import React, { useState, useMemo } from 'react';
import { 
  DollarSign, Download, Sparkles, BarChart3, PlusCircle, Calendar, AlertCircle, ShoppingBag 
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, 
  Tooltip, PieChart, Pie, Cell 
} from 'recharts';
import { Order, DailyEODReport, OutletSettings } from '../types';
import { formatCurrency } from '../lib/formatters';

interface AnalyticsViewProps {
  orders: Order[];
  eodReports: DailyEODReport[];
  settings: OutletSettings;
  onStartNewOrder?: () => void;
}

const PALETTE = ['#b45309', '#047857', '#1d4ed8', '#7c3aed', '#be185d', '#0f766e', '#c2410c'];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  orders,
  eodReports,
  settings,
  onStartNewOrder
}) => {
  const [timeframe, setTimeframe] = useState<'month' | 'quarter' | 'year' | 'all'>('month');
  const [excludedHeroIds, setExcludedHeroIds] = useState<string[]>([]);

  // Aggregate all completed orders & EOD data
  const allCompletedOrders = useMemo(() => {
    return orders.filter((o) => o.status === 'completed');
  }, [orders]);

  const hasHistoricalData = allCompletedOrders.length > 0 || eodReports.length > 0;

  // Generate Daily Trend Data from EOD reports + Live Orders
  const dailyTrendData = useMemo(() => {
    const map: { [date: string]: { date: string; revenue: number; orders: number; label: string } } = {};

    // From EOD reports
    eodReports.forEach((eod) => {
      const shortDate = eod.date.slice(5); // MM-DD
      map[eod.date] = {
        date: eod.date,
        label: shortDate,
        revenue: eod.totalRevenue,
        orders: eod.totalOrders
      };
    });

    // From today's completed orders
    const today = new Date().toISOString().slice(0, 10);
    const todayOrders = allCompletedOrders.filter((o) => (o.completedAt || o.createdAt).slice(0, 10) === today);
    if (todayOrders.length > 0) {
      const todayRev = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      map[today] = {
        date: today,
        label: today.slice(5),
        revenue: todayRev,
        orders: todayOrders.length
      };
    }

    const sorted = Object.values(map).sort((a, b) => a.date.localeCompare(b.date));

    if (timeframe === 'month') return sorted.slice(-30);
    if (timeframe === 'quarter') return sorted.slice(-90);
    return sorted;
  }, [eodReports, allCompletedOrders, timeframe]);

  // Monthly Aggregated Data for Yearly View
  const monthlyYearlyData = useMemo(() => {
    const monthMap: { [month: string]: { month: string; revenue: number; orders: number } } = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Initialize current year months
    const currentYear = new Date().getFullYear();
    months.forEach((m, idx) => {
      const key = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
      monthMap[key] = { month: m, revenue: 0, orders: 0 };
    });

    eodReports.forEach((eod) => {
      const monthKey = eod.date.slice(0, 7);
      if (monthMap[monthKey]) {
        monthMap[monthKey].revenue += eod.totalRevenue;
        monthMap[monthKey].orders += eod.totalOrders;
      }
    });

    // Also factor in completed orders of current year
    allCompletedOrders.forEach((o) => {
      const dateStr = o.completedAt || o.createdAt;
      const monthKey = dateStr.slice(0, 7);
      if (monthMap[monthKey]) {
        monthMap[monthKey].revenue += o.totalAmount;
        monthMap[monthKey].orders += 1;
      }
    });

    return Object.values(monthMap);
  }, [eodReports, allCompletedOrders]);

  // Aggregate All Sold Items to compute the "HERO SELLING INDEX"
  const heroSellingIndex = useMemo(() => {
    const itemMap: {
      [id: string]: {
        id: string;
        name: string;
        category: string;
        quantity: number;
        revenue: number;
        avgPrice: number;
      };
    } = {};

    // Aggregate from orders
    allCompletedOrders.forEach((o) => {
      o.items.forEach((item) => {
        if (!itemMap[item.itemId]) {
          itemMap[item.itemId] = {
            id: item.itemId,
            name: item.name,
            category: item.category || 'General',
            quantity: 0,
            revenue: 0,
            avgPrice: item.price
          };
        }
        itemMap[item.itemId].quantity += item.quantity;
        itemMap[item.itemId].revenue += item.price * item.quantity;
      });
    });

    // Also factor in past EOD top items if historical
    eodReports.forEach((eod) => {
      eod.topSellingItems?.forEach((top) => {
        if (!itemMap[top.itemId]) {
          itemMap[top.itemId] = {
            id: top.itemId,
            name: top.name,
            category: 'Popular',
            quantity: 0,
            revenue: 0,
            avgPrice: Math.round(top.revenue / Math.max(1, top.quantity))
          };
        }
        itemMap[top.itemId].quantity += top.quantity;
        itemMap[top.itemId].revenue += top.revenue;
      });
    });

    const totalAllRevenue = Object.values(itemMap).reduce((s, i) => s + i.revenue, 0);
    const sorted = Object.values(itemMap).sort((a, b) => b.revenue - a.revenue);

    return sorted.map((item, index) => {
      const contributionPercent = totalAllRevenue > 0 ? (item.revenue / totalAllRevenue) * 100 : 0;
      let badge = 'Regular Seller';
      if (index === 0) badge = '👑 #1 HERO SELLER';
      else if (index <= 2) badge = '🔥 High Volume Hero';
      else if (item.avgPrice > 100 && item.quantity > 10) badge = '💎 Margin Champion';
      else if (index <= 5) badge = '⚡ Fast Mover';

      return {
        ...item,
        rank: index + 1,
        contributionPercent,
        badge
      };
    });
  }, [allCompletedOrders, eodReports]);

  // Overall Report Metrics adjusted by Hero Filter
  const filteredHeroItems = useMemo(() => {
    return heroSellingIndex.filter((item) => !excludedHeroIds.includes(item.id));
  }, [heroSellingIndex, excludedHeroIds]);

  const totalIndexedRevenue = useMemo(() => {
    return filteredHeroItems.reduce((sum, item) => sum + item.revenue, 0);
  }, [filteredHeroItems]);

  const totalIndexedQty = useMemo(() => {
    return filteredHeroItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [filteredHeroItems]);

  // Category Distribution for Pie Chart
  const categoryShareData = useMemo(() => {
    const catMap: { [cat: string]: number } = {};
    filteredHeroItems.forEach((item) => {
      catMap[item.category] = (catMap[item.category] || 0) + item.revenue;
    });
    return Object.keys(catMap).map((cat) => ({
      name: cat,
      value: catMap[cat]
    }));
  }, [filteredHeroItems]);

  const toggleHeroItemExclusion = (id: string) => {
    setExcludedHeroIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleExportCSV = () => {
    let csv = 'Hero Rank,Item Name,Category,Quantity Sold,Total Revenue,Contribution %\n';
    heroSellingIndex.forEach((item) => {
      csv += `${item.rank},"${item.name}","${item.category}",${item.quantity},${item.revenue},${item.contributionPercent.toFixed(2)}%\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `The_Addabaj_Hero_Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // If no completed orders or EOD reports exist yet, show the authentic "Not Sufficient Data" state
  if (!hasHistoricalData) {
    return (
      <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6 bg-[#FAF7F2] min-h-[calc(100vh-100px)] flex flex-col justify-center items-center">
        <div className="bg-white border border-amber-900/10 rounded-3xl p-6 sm:p-10 shadow-xs max-w-2xl w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center mx-auto shadow-xs">
            <BarChart3 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/90 text-amber-900 text-xs font-bold border border-amber-300">
              <AlertCircle className="w-3.5 h-3.5 text-amber-800" />
              <span>Awaiting Real Business Transactions</span>
            </div>
            <h2 className="font-brand font-bold text-2xl text-stone-900 uppercase tracking-wide">
              Not Sufficient Data Available
            </h2>
            <p className="text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
              Monthly, quarterly, and yearly sales patterns and the Hero Product Index require completed customer bills and archived End-of-Day (Z-Reports). 
              <br /><br />
              Zero fake data is generated. All analytics will automatically populate in real time once real orders are taken and settled.
            </p>
          </div>

          {/* Real Status Metrics Grid */}
          <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-stone-50 border border-stone-200 text-left font-mono">
            <div>
              <span className="text-[11px] text-stone-500 font-sans block">Completed Bills</span>
              <span className="text-lg font-black text-stone-800">{allCompletedOrders.length}</span>
            </div>
            <div>
              <span className="text-[11px] text-stone-500 font-sans block">Archived EODs</span>
              <span className="text-lg font-black text-stone-800">{eodReports.length}</span>
            </div>
            <div>
              <span className="text-[11px] text-stone-500 font-sans block">Cumulative Sales</span>
              <span className="text-lg font-black text-emerald-700">{formatCurrency(0, settings.currencySymbol)}</span>
            </div>
          </div>

          {onStartNewOrder && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onStartNewOrder}
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-xs transition active:scale-95"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Start Taking Real Orders (POS)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 bg-[#FAF7F2] min-h-[calc(100vh-100px)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-amber-900/10 bg-white p-5 rounded-3xl shadow-xs">
        <div>
          <h2 className="font-brand font-bold text-xl text-stone-900 flex items-center gap-2.5 uppercase tracking-wide">
            Monthly & Yearly Analytics
            <span className="px-3 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
              Hero Selling Index
            </span>
          </h2>
          <p className="text-xs text-stone-500 font-medium mt-0.5">Cumulative sales reports, seasonal trends & hero item revenue drivers</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Timeframe selector */}
          <div className="flex items-center bg-stone-100 border border-stone-200 rounded-2xl p-1 shrink-0">
            {[
              { id: 'month', label: 'Last 30 Days' },
              { id: 'quarter', label: '90 Days' },
              { id: 'year', label: 'Year 2026' }
            ].map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                  timeframe === tf.id ? 'bg-amber-700 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 rounded-2xl text-xs font-bold transition shadow-xs"
          >
            <Download className="w-4 h-4 text-stone-600" />
            CSV Report
          </button>
        </div>
      </div>

      {/* Top Aggregated Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-amber-900/10 p-5 rounded-3xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-1">
            <span>Cumulative Indexed Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-amber-900 font-mono">
            {formatCurrency(totalIndexedRevenue, settings.currencySymbol)}
          </div>
          <div className="text-[11px] text-stone-400 mt-1">Across active hero products</div>
        </div>

        <div className="bg-white border border-amber-900/10 p-5 rounded-3xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-1">
            <span>Total Units Sold</span>
            <Sparkles className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-2xl font-black text-stone-900 font-mono">{totalIndexedQty} pcs</div>
          <div className="text-[11px] text-stone-400 mt-1">Total items served</div>
        </div>

        <div className="bg-white border border-amber-900/10 p-5 rounded-3xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 font-semibold mb-1">
            <span>Top Revenue Driver</span>
            <span className="text-xs text-amber-800 font-bold font-brand">👑 RANK 1</span>
          </div>
          <div className="text-xl font-bold text-stone-900 truncate">
            {heroSellingIndex[0]?.name || 'N/A'}
          </div>
          <div className="text-[11px] text-stone-400 mt-1">
            {heroSellingIndex[0] ? `${formatCurrency(heroSellingIndex[0].revenue, settings.currencySymbol)} (${heroSellingIndex[0].contributionPercent.toFixed(1)}% of total)` : 'No sales yet'}
          </div>
        </div>
      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Revenue Trend Area Chart */}
        <div className="lg:col-span-8 bg-white border border-amber-900/10 p-6 rounded-3xl space-y-3 shadow-xs">
          <h3 className="font-brand font-bold text-sm text-stone-900 uppercase">
            {timeframe === 'year' ? 'Yearly Month-by-Month Growth' : 'Daily Cumulative Sales Trend'}
          </h3>
          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              {timeframe === 'year' ? (
                <BarChart data={monthlyYearlyData}>
                  <XAxis dataKey="month" stroke="#a8a29e" fontSize={11} />
                  <YAxis stroke="#a8a29e" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e7e5e4', borderRadius: '16px', fontSize: '12px' }}
                    formatter={(val: any) => [formatCurrency(Number(val), settings.currencySymbol), 'Revenue']}
                  />
                  <Bar dataKey="revenue" fill="#b45309" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <AreaChart data={dailyTrendData}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#b45309" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#b45309" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" stroke="#a8a29e" fontSize={11} />
                  <YAxis stroke="#a8a29e" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e7e5e4', borderRadius: '16px', fontSize: '12px' }}
                    formatter={(val: any) => [formatCurrency(Number(val), settings.currencySymbol), 'Sales']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#b45309" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Contribution Pie */}
        <div className="lg:col-span-4 bg-white border border-amber-900/10 p-6 rounded-3xl space-y-3 flex flex-col justify-between shadow-xs">
          <h3 className="font-brand font-bold text-sm text-stone-900 uppercase">Category Share</h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryShareData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {categoryShareData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e7e5e4', borderRadius: '12px', fontSize: '12px' }}
                  formatter={(val: any) => [formatCurrency(Number(val), settings.currencySymbol), 'Revenue']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1 text-xs pt-2 border-t border-stone-100 max-h-24 overflow-y-auto">
            {categoryShareData.map((cat, i) => (
              <div key={cat.name} className="flex justify-between items-center text-stone-700">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
                  <span className="font-medium">{cat.name}</span>
                </div>
                <span className="font-mono font-bold">{formatCurrency(cat.value, settings.currencySymbol)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hero Selling Index Interactive Table */}
      <div className="bg-white border border-amber-900/10 rounded-3xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
          <div>
            <h3 className="font-brand font-bold text-base text-stone-900 uppercase tracking-wide">
              Hero Selling Index (Item-by-Item Breakdown)
            </h3>
            <p className="text-xs text-stone-500 font-medium">
              Toggle items to model overall sales without specific menu products
            </p>
          </div>
          {excludedHeroIds.length > 0 && (
            <button
              type="button"
              onClick={() => setExcludedHeroIds([])}
              className="text-xs text-amber-800 font-bold hover:underline"
            >
              Reset Filters ({excludedHeroIds.length} hidden)
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 font-brand uppercase text-[11px]">
                <th className="py-2.5 px-3">Hero Rank</th>
                <th className="py-2.5 px-3">Dish / Item</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">Units Sold</th>
                <th className="py-2.5 px-3 text-right">Total Revenue</th>
                <th className="py-2.5 px-3 text-right">% Contribution</th>
                <th className="py-2.5 px-3 text-center">Status in Model</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {heroSellingIndex.map((item) => {
                const isExcluded = excludedHeroIds.includes(item.id);

                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-[#FAF7F2] transition ${
                      isExcluded ? 'opacity-40 bg-stone-50 line-through' : ''
                    }`}
                  >
                    <td className="py-3 px-3 font-bold">
                      <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-mono">
                        #{item.rank}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-bold text-stone-900">
                      {item.name}
                      <span className="ml-2 px-2 py-0.5 text-[10px] rounded-full bg-amber-50 text-amber-900 border border-amber-200 font-semibold no-underline">
                        {item.badge}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-stone-500 font-medium">{item.category}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-stone-800">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-amber-900">
                      {formatCurrency(item.revenue, settings.currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-stone-700">
                      {item.contributionPercent.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggleHeroItemExclusion(item.id)}
                        className={`px-3 py-1 rounded-xl text-[11px] font-bold transition ${
                          isExcluded
                            ? 'bg-stone-200 text-stone-600'
                            : 'bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300'
                        }`}
                      >
                        {isExcluded ? 'Include' : 'Exclude'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
