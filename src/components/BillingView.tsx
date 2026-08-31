import React, { useState } from 'react';
import { 
  Printer, Bluetooth, Check, QrCode, Banknote, CreditCard, 
  Clock, Share2, Receipt, ArrowLeft, Utensils, Package, Trash2, Plus, Minus
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Order, OrderItem, KOT, OutletSettings, PaymentMethod, OrderType } from '../types';
import { formatCurrency, generateUpiQrUrl, generateWhatsAppBillLink } from '../lib/formatters';
import { BluetoothPrinterService } from '../lib/bluetoothPrinter';
import { StorageService } from '../lib/storage';

interface BillingViewProps {
  order: Order;
  settings: OutletSettings;
  isBluetoothConnected: boolean;
  onBackToPOS: () => void;
  onAddItemsToOrder?: (order: Order) => void;
  onSettleOrder: (order: Order) => void;
  onTriggerPrint: (order: Order, mode: 'bluetooth' | 'browser') => void;
}

export const BillingView: React.FC<BillingViewProps> = ({
  order,
  settings,
  isBluetoothConnected,
  onBackToPOS,
  onAddItemsToOrder,
  onSettleOrder,
  onTriggerPrint
}) => {
  // Order Type at TOP of Billing window
  const [orderType, setOrderType] = useState<OrderType>(order.orderType || 'dine_in');
  
  // Per-item parcel charge calculations
  const totalItemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const perItemParcelRate = settings.takeawayParcelCharge || 10;
  const initialParcelEnabled = order.parcelCharge > 0 || (order.orderType === 'takeaway' && order.parcelCharge !== 0);
  const [isParcelChargeEnabled, setIsParcelChargeEnabled] = useState<boolean>(initialParcelEnabled);

  // Payment & Discount State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(order.paymentMethod || 'cash');
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>(order.discountType || 'percentage');
  const [discountValue, setDiscountValue] = useState<number>(order.discountValue || 0);
  const [customerName, setCustomerName] = useState<string>(order.customerName || '');
  const [customerPhone, setCustomerPhone] = useState<string>(order.customerPhone || '');
  
  // Settlement state
  const [isSettled, setIsSettled] = useState<boolean>(order.status === 'completed');
  const [settledOrder, setSettledOrder] = useState<Order>(order);

  // Recalculate Totals
  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  let discountAmount = 0;
  if (discountType === 'percentage') {
    discountAmount = Math.round((subtotal * Math.min(100, Math.max(0, discountValue))) / 100);
  } else {
    discountAmount = Math.min(subtotal, Math.max(0, discountValue));
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  
  // GST Tax - Applies to both Dine-In and Takeaway when enabled in Settings
  const taxRate = settings.enableTax ? (settings.taxRate || 0) : 0;
  const taxAmount = settings.enableTax ? Math.round((taxableAmount * taxRate) / 100) : 0;

  // Service Charge - Applies to both Dine-In and Takeaway when enabled in Settings
  const serviceChargeRate = settings.enableServiceCharge ? (settings.serviceChargeRate || 0) : 0;
  const serviceChargeAmount = settings.enableServiceCharge ? Math.round((taxableAmount * serviceChargeRate) / 100) : 0;
  
  // Calculate per-dish parcel charge for takeaway (e.g. 2 fish thali -> 2 x ₹10 = ₹20)
  const parcelCharge = (orderType === 'takeaway' && isParcelChargeEnabled)
    ? (perItemParcelRate * totalItemCount)
    : 0;

  // For Scenario 1: if previouslyPaidAmount is present, grandTotal is previouslyPaidAmount + added items
  const previouslyPaid = order.previouslyPaidAmount || 0;
  const grandTotal = previouslyPaid > 0
    ? (order.totalAmount || Math.max(0, taxableAmount + serviceChargeAmount + parcelCharge + taxAmount))
    : Math.max(0, taxableAmount + serviceChargeAmount + parcelCharge + taxAmount);

  // Payable amount due right now (difference for Scenario 1, or full grandTotal for Scenario 2)
  const payableAmountDue = previouslyPaid > 0
    ? Math.max(0, grandTotal - previouslyPaid)
    : grandTotal;

  // Cash Tendered State initialized to payable amount due
  const [cashTendered, setCashTendered] = useState<string>(payableAmountDue.toString());
  const tenderedNum = parseFloat(cashTendered) || 0;
  const changeToReturn = Math.max(0, tenderedNum - payableAmountDue);

  const handleSettle = async (triggerPrint: boolean = false, printMode: 'bluetooth' | 'browser' = 'bluetooth') => {
    const assignedTableOrType = orderType === 'dine_in' ? 'Dine-In' : 'Takeaway';
    let nextKots: KOT[] = order.kots ? [...order.kots] : [];

    // Ensure KOT is generated for kitchen display (settled or not)
    const unprintedItems = order.items.filter((i) => !i.kotPrinted);
    if (nextKots.length === 0 || unprintedItems.length > 0) {
      const generatedKotNum = StorageService.getNextKOTNumber();
      const newKOT: KOT = {
        id: `kot-${Date.now()}`,
        kotNumber: generatedKotNum,
        orderId: order.id,
        tableNumber: assignedTableOrType,
        orderType,
        items: (unprintedItems.length > 0 ? unprintedItems : order.items).map((i) => ({
          itemId: i.itemId,
          name: i.name,
          quantity: i.quantity,
          notes: i.notes,
          isVeg: i.isVeg
        })),
        timestamp: new Date().toISOString(),
        status: 'pending'
      };
      nextKots.push(newKOT);
    }

    const finalizedItems: OrderItem[] = order.items.map((i) => ({
      ...i,
      kotPrinted: true
    }));

    const updated: Order = {
      ...order,
      orderType,
      tableNumber: assignedTableOrType,
      items: finalizedItems,
      subtotal,
      discountType,
      discountValue,
      discountAmount,
      taxRate: previouslyPaid > 0 ? (order.taxRate || 0) : taxRate,
      taxAmount: previouslyPaid > 0 ? (order.taxAmount || 0) : taxAmount,
      serviceChargeRate: previouslyPaid > 0 ? (order.serviceChargeRate || 0) : serviceChargeRate,
      serviceChargeAmount: previouslyPaid > 0 ? (order.serviceChargeAmount || 0) : serviceChargeAmount,
      parcelCharge: previouslyPaid > 0 ? (order.parcelCharge || 0) : parcelCharge,
      totalAmount: grandTotal,
      previouslyPaidAmount: grandTotal, // Mark fully paid once settled
      paymentMethod,
      amountReceived: paymentMethod === 'cash' ? (tenderedNum || payableAmountDue) : payableAmountDue,
      changeReturned: paymentMethod === 'cash' ? changeToReturn : 0,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      kots: nextKots,
      status: 'completed',
      completedAt: new Date().toISOString()
    };

    setSettledOrder(updated);
    setIsSettled(true);
    onSettleOrder(updated);

    try {
      confetti({
        particleCount: 65,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch {}

    if (triggerPrint) {
      if (printMode === 'bluetooth' && isBluetoothConnected) {
        const bytes = BluetoothPrinterService.generateBillEscPos(updated, settings);
        await BluetoothPrinterService.sendRawCommands(bytes);
      } else {
        onTriggerPrint(updated, 'browser');
      }
    }
  };

  const handleQuickCash = (amount: number) => {
    setCashTendered(amount.toString());
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-5 bg-[#FAF7F2] min-h-[calc(100vh-100px)]">
      {/* 1. Top Navigation & Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-3xl border border-amber-900/10 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToPOS}
            className="p-2.5 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 transition active:scale-95"
            title="Back to POS Ordering"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-brand font-bold text-lg sm:text-xl text-stone-900 uppercase tracking-wide">
                Billing & Settlement
              </h2>
              <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-mono font-bold text-xs border border-amber-300">
                Bill #{order.billNumber}
              </span>
            </div>
            <p className="text-xs text-stone-500 font-medium mt-0.5">
              Order #{order.orderNumber} • {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>

        {/* TOP LEVEL DINE IN vs TAKE AWAY TOGGLE & Quick New Order Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-stone-100 p-1.5 rounded-2xl border border-stone-200 w-full sm:w-auto">
            <button
              type="button"
              disabled={isSettled}
              onClick={() => setOrderType('dine_in')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                orderType === 'dine_in'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Utensils className="w-4 h-4" />
              <span>Dine In</span>
            </button>
            <button
              type="button"
              disabled={isSettled}
              onClick={() => setOrderType('takeaway')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                orderType === 'takeaway'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Take Away</span>
            </button>
          </div>

          {onAddItemsToOrder && !isSettled && (
            <button
              type="button"
              onClick={() => onAddItemsToOrder(order)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs shadow-xs transition active:scale-95"
              title="Add more items to this ongoing order and revise the bill"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add More Items to Order</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToPOS}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 font-bold text-xs shadow-xs transition active:scale-95"
          >
            <span>New Order</span>
          </button>
        </div>
      </div>

      {/* 2. Main Billing Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Itemized Details & Bill Calculations */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          {/* Order Items Box */}
          <div className="bg-white rounded-3xl p-5 border border-amber-900/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h3 className="font-brand font-bold text-xs text-stone-700 uppercase tracking-wider">
                Order Items ({totalItemCount} Total Qty)
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-stone-500 font-semibold uppercase">
                  {orderType === 'takeaway' ? 'Take Away' : 'Dine In'}
                </span>
                {onAddItemsToOrder && !isSettled && (
                  <button
                    type="button"
                    onClick={() => onAddItemsToOrder(order)}
                    className="px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-300 transition flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-amber-700" />
                    <span>Add Dishes</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs py-1.5 border-b border-stone-100">
                  <div className="pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                      <span className="font-bold text-stone-900">{item.name}</span>
                    </div>
                    <div className="text-[11px] text-stone-500 font-mono mt-0.5">
                      {formatCurrency(item.price, settings.currencySymbol)} × {item.quantity}
                    </div>
                  </div>
                  <div className="font-mono font-bold text-stone-900">
                    {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                  </div>
                </div>
              ))}
            </div>

            {/* Discount Inputs */}
            {!isSettled && (
              <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="text-stone-600 font-semibold">Bill Discount:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDiscountType('percentage')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      discountType === 'percentage' ? 'bg-amber-700 text-white' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('flat')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      discountType === 'flat' ? 'bg-amber-700 text-white' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {settings.currencySymbol}
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={discountValue || ''}
                    onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="w-16 px-2.5 py-1 text-right text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900 font-bold focus:outline-none focus:border-amber-600 font-mono"
                  />
                </div>
              </div>
            )}

            {/* Parcel Charge Section for Takeaway */}
            {orderType === 'takeaway' && (
              <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-amber-950 block">Parcel Charge ({settings.currencySymbol}{perItemParcelRate} / dish)</span>
                    <span className="text-[11px] text-stone-500 font-medium">
                      {totalItemCount} dishes × {formatCurrency(perItemParcelRate, settings.currencySymbol)} = {formatCurrency(perItemParcelRate * totalItemCount, settings.currencySymbol)}
                    </span>
                  </div>

                  {!isSettled && (
                    <button
                      type="button"
                      onClick={() => setIsParcelChargeEnabled(!isParcelChargeEnabled)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        isParcelChargeEnabled
                          ? 'bg-amber-700 text-white shadow-xs'
                          : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {isParcelChargeEnabled ? 'Applied (₹' + (perItemParcelRate * totalItemCount) + ')' : 'Waived (₹0)'}
                    </button>
                  )}
                </div>
                {isParcelChargeEnabled ? (
                  <p className="text-[10px] text-amber-900 font-medium">
                    Cashier note: Tap button above to waive/remove parcel charge if needed.
                  </p>
                ) : (
                  <p className="text-[10px] text-stone-500 font-medium">
                    Parcel fee waived for this bill.
                  </p>
                )}
              </div>
            )}

            {/* Calculations Breakdown */}
            <div className="pt-3 border-t border-stone-200 text-xs space-y-1.5 text-stone-600 font-medium">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono font-bold text-stone-800">{formatCurrency(subtotal, settings.currencySymbol)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount</span>
                  <span className="font-mono font-bold">-{formatCurrency(discountAmount, settings.currencySymbol)}</span>
                </div>
              )}

              {parcelCharge > 0 && (
                <div className="flex justify-between text-amber-900 font-bold">
                  <span>Parcel Packaging ({totalItemCount} items)</span>
                  <span className="font-mono">+{formatCurrency(parcelCharge, settings.currencySymbol)}</span>
                </div>
              )}

              {settings.enableServiceCharge && (
                <div className="flex justify-between text-stone-700">
                  <span>Service Charge ({serviceChargeRate}%)</span>
                  <span className="font-mono font-bold">+{formatCurrency(serviceChargeAmount, settings.currencySymbol)}</span>
                </div>
              )}

              {settings.enableTax && (
                <div className="flex justify-between text-stone-700">
                  <span>GST ({settings.taxRate}%)</span>
                  <span className="font-mono font-bold">+{formatCurrency(taxAmount, settings.currencySymbol)}</span>
                </div>
              )}

              {previouslyPaid > 0 ? (
                <>
                  <div className="flex justify-between text-stone-700">
                    <span>Total Bill Value</span>
                    <span className="font-mono font-bold">{formatCurrency(grandTotal, settings.currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-800 font-semibold">
                    <span>Amount Already Paid</span>
                    <span className="font-mono font-bold">-{formatCurrency(previouslyPaid, settings.currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-3 border-t border-stone-200 text-stone-900 font-bold">
                    <span className="font-brand uppercase tracking-wider text-sm text-amber-900">Net Payable (Difference):</span>
                    <span className="text-2xl text-amber-900 font-black font-mono">
                      {formatCurrency(payableAmountDue, settings.currencySymbol)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-baseline pt-3 border-t border-stone-200 text-stone-900 font-bold">
                  <span className="font-brand uppercase tracking-wider text-sm">Grand Total:</span>
                  <span className="text-2xl text-amber-900 font-black font-mono">
                    {formatCurrency(grandTotal, settings.currencySymbol)}
                  </span>
                </div>
              )}
            </div>

            {/* Optional Customer info */}
            <div className="pt-2 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name"
                disabled={isSettled}
                className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-600"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (WhatsApp Bill)"
                disabled={isSettled}
                className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Payment Methods & Instant Settlement Panel */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-amber-900/10 shadow-xs flex-1 flex flex-col justify-between space-y-5">
            {!isSettled ? (
              <>
                {/* 1. Payment Methods Selection */}
                <div>
                  <label className="text-xs font-brand font-bold text-stone-700 uppercase tracking-wider mb-2.5 block">
                    Choose Payment Method
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { id: 'cash', label: 'Cash Payment', icon: Banknote },
                      { id: 'upi', label: 'UPI QR Code', icon: QrCode },
                      { id: 'card', label: 'Card / POS', icon: CreditCard },
                      { id: 'due', label: 'Customer Due/Tab', icon: Clock }
                    ].map((mode) => {
                      const Icon = mode.icon;
                      const isSelected = paymentMethod === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setPaymentMethod(mode.id as PaymentMethod)}
                          className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border transition-all text-xs font-bold ${
                            isSelected
                              ? 'bg-amber-700 text-white border-amber-700 shadow-md shadow-amber-900/10'
                              : 'bg-stone-50 border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                          }`}
                        >
                          <Icon className="w-5 h-5 mb-1.5" />
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Interactive Mode Content */}
                <div className="bg-[#FAF7F2] p-5 rounded-3xl border border-amber-900/10 flex-1 flex flex-col justify-center">
                  {/* CASH CALCULATOR */}
                  {paymentMethod === 'cash' && (
                    <div className="space-y-4 max-w-md mx-auto w-full">
                      <div className="flex items-center justify-between text-xs text-stone-600 font-medium">
                        <span>Enter Cash Tendered by Customer:</span>
                        <span className="font-mono font-bold text-stone-900">
                          Due: {formatCurrency(payableAmountDue, settings.currencySymbol)}
                        </span>
                      </div>
                      <input
                        type="number"
                        min="0"
                        value={cashTendered}
                        onChange={(e) => setCashTendered(e.target.value)}
                        className="w-full text-center text-3xl font-black bg-white border border-stone-200 rounded-2xl py-3 text-stone-900 font-mono focus:outline-none focus:border-amber-600 shadow-xs"
                      />
                      {/* Quick Denominations */}
                      <div className="flex gap-2 justify-center flex-wrap">
                        {[payableAmountDue, Math.ceil(payableAmountDue / 50) * 50, Math.ceil(payableAmountDue / 100) * 100, 200, 500].filter((v, i, a) => a.indexOf(v) === i && v >= payableAmountDue && v > 0).map((amt, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleQuickCash(amt)}
                            className="px-3.5 py-1.5 text-xs font-bold rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 shadow-xs font-mono"
                          >
                            {formatCurrency(amt, settings.currencySymbol)}
                          </button>
                        ))}
                      </div>
                      {/* Change Return Box */}
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-900">Change to Return:</span>
                        <span className="text-xl font-black text-emerald-900 font-mono">
                          {formatCurrency(changeToReturn, settings.currencySymbol)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* UPI DYNAMIC QR */}
                  {paymentMethod === 'upi' && (
                    <div className="flex flex-col items-center justify-center text-center space-y-3 py-2">
                      <p className="text-xs font-bold text-stone-700">Scan Dynamic QR Code for Instant Verification</p>
                      <div className="p-3 bg-white rounded-2xl shadow-sm border border-stone-200 inline-block">
                        <img
                          src={generateUpiQrUrl(settings.upiVpa, settings.upiPayeeName, grandTotal, order.billNumber)}
                          alt="UPI QR Code"
                          className="w-36 h-36 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="text-xs text-amber-900 font-mono font-bold bg-amber-50 px-3 py-1 rounded-xl border border-amber-200">
                        {settings.upiVpa} • {formatCurrency(grandTotal, settings.currencySymbol)}
                      </div>
                      <p className="text-[11px] text-stone-500">Supports GPay, PhonePe, Paytm, Amazon Pay & BHIM</p>
                    </div>
                  )}

                  {/* CARD PAYMENT */}
                  {paymentMethod === 'card' && (
                    <div className="text-center py-6 space-y-2">
                      <CreditCard className="w-12 h-12 text-amber-800 mx-auto" />
                      <p className="text-sm font-bold text-stone-800">
                        Swipe/Tap card on POS machine for{' '}
                        <strong className="text-amber-900 font-mono">{formatCurrency(grandTotal, settings.currencySymbol)}</strong>
                      </p>
                      <p className="text-xs text-stone-500">Confirm payment approval on machine before settling.</p>
                    </div>
                  )}

                  {/* DUE / TAB */}
                  {paymentMethod === 'due' && (
                    <div className="text-center py-5 space-y-2 max-w-sm mx-auto">
                      <Clock className="w-10 h-10 text-amber-800 mx-auto" />
                      <p className="text-xs font-bold text-amber-900 uppercase">Customer Credit / Tab</p>
                      <p className="text-xs text-stone-600">
                        This order amount ({formatCurrency(grandTotal, settings.currencySymbol)}) will be registered in customer tab ledger and calculated in EOD sales totals.
                      </p>
                    </div>
                  )}
                </div>

                {/* 3. Action Settle Buttons */}
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleSettle(true, 'bluetooth')}
                      className="py-3.5 rounded-2xl bg-amber-700 hover:bg-amber-800 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-900/10 transition"
                    >
                      <Bluetooth className="w-4 h-4" />
                      Settle & BT Print
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSettle(true, 'browser')}
                      className="py-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-800 font-bold text-xs flex items-center justify-center gap-2 border border-stone-300 transition shadow-xs"
                    >
                      <Printer className="w-4 h-4" />
                      Settle & Slip Print
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSettle(false)}
                    className="w-full py-3 rounded-2xl bg-white hover:bg-stone-50 text-stone-700 hover:text-stone-900 text-xs font-bold border border-stone-200 transition"
                  >
                    Settle Only (No Print)
                  </button>
                </div>
              </>
            ) : (
              /* ALREADY SETTLED VIEW */
              <div className="flex-1 flex flex-col justify-center items-center text-center space-y-5 py-6">
                <div className="w-20 h-20 rounded-full bg-emerald-100 border-2 border-emerald-500 text-emerald-700 flex items-center justify-center shadow-xs">
                  <Check className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="text-xl font-brand font-bold text-stone-900 uppercase">Bill #{settledOrder.billNumber} Settled!</h3>
                  <p className="text-xs text-stone-600 mt-1.5 font-medium">
                    Payment of <strong className="text-amber-900 font-mono text-sm">{formatCurrency(settledOrder.totalAmount, settings.currencySymbol)}</strong> received via{' '}
                    <strong className="text-emerald-800 uppercase">{settledOrder.paymentMethod}</strong>
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 w-full max-w-md pt-2">
                  <button
                    type="button"
                    onClick={onBackToPOS}
                    className="w-full py-4 rounded-2xl bg-amber-700 hover:bg-amber-800 active:scale-95 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-900/15 transition"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Start Next Order (POS)</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={async () => {
                        if (isBluetoothConnected) {
                          const bytes = BluetoothPrinterService.generateBillEscPos(settledOrder, settings);
                          await BluetoothPrinterService.sendRawCommands(bytes);
                        } else {
                          onTriggerPrint(settledOrder, 'browser');
                        }
                      }}
                      className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-white hover:bg-stone-50 text-stone-800 text-xs font-bold border border-stone-300 transition shadow-xs"
                    >
                      <Printer className="w-4 h-4" />
                      Reprint Slip
                    </button>

                    <a
                      href={generateWhatsAppBillLink(settledOrder, settings, customerPhone)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-xs"
                    >
                      <Share2 className="w-4 h-4" />
                      WhatsApp Bill
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
