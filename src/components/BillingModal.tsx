import React, { useState } from 'react';
import { 
  X, Printer, Bluetooth, Check, QrCode, Banknote, CreditCard, 
  Clock, Share2, Receipt
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Order, OutletSettings, PaymentMethod } from '../types';
import { formatCurrency, generateUpiQrUrl, generateWhatsAppBillLink } from '../lib/formatters';
import { BluetoothPrinterService } from '../lib/bluetoothPrinter';

interface BillingModalProps {
  order: Order;
  settings: OutletSettings;
  isBluetoothConnected: boolean;
  onClose: () => void;
  onSettleOrder: (order: Order) => void;
  onTriggerPrint: (order: Order, mode: 'bluetooth' | 'browser') => void;
}

export const BillingModal: React.FC<BillingModalProps> = ({
  order,
  settings,
  isBluetoothConnected,
  onClose,
  onSettleOrder,
  onTriggerPrint
}) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashTendered, setCashTendered] = useState<string>(order.totalAmount.toString());
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>(order.discountType);
  const [discountValue, setDiscountValue] = useState<number>(order.discountValue);
  const [customerName, setCustomerName] = useState<string>(order.customerName || '');
  const [customerPhone, setCustomerPhone] = useState<string>(order.customerPhone || '');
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
  const taxAmount = settings.enableTax ? Math.round((taxableAmount * settings.taxRate) / 100) : 0;
  const serviceChargeRate = order.serviceChargeRate ?? (settings.enableServiceCharge ? settings.serviceChargeRate : 5);
  const serviceChargeAmount = settings.enableServiceCharge ? Math.round((taxableAmount * serviceChargeRate) / 100) : 0;
  const parcelCharge = order.parcelCharge || (order.orderType === 'takeaway' ? (settings.takeawayParcelCharge || 10) : 0);
  const grandTotal = Math.max(0, taxableAmount + serviceChargeAmount + parcelCharge + taxAmount);

  const tenderedNum = parseFloat(cashTendered) || 0;
  const changeToReturn = Math.max(0, tenderedNum - grandTotal);

  const handleSettle = async (triggerPrint: boolean = false, printMode: 'bluetooth' | 'browser' = 'bluetooth') => {
    const updated: Order = {
      ...order,
      subtotal,
      discountType,
      discountValue,
      discountAmount,
      taxRate: settings.enableTax ? settings.taxRate : 0,
      taxAmount,
      serviceChargeRate,
      serviceChargeAmount,
      parcelCharge,
      totalAmount: grandTotal,
      paymentMethod,
      amountReceived: paymentMethod === 'cash' ? (tenderedNum || grandTotal) : grandTotal,
      changeReturned: paymentMethod === 'cash' ? changeToReturn : 0,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      status: 'completed',
      completedAt: new Date().toISOString()
    };

    setSettledOrder(updated);
    setIsSettled(true);
    onSettleOrder(updated);

    try {
      confetti({
        particleCount: 70,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white border border-amber-900/15 rounded-3xl shadow-2xl overflow-hidden text-stone-900 flex flex-col my-auto max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-900/10 bg-[#FAF7F2]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-brand font-bold text-stone-900 text-base uppercase tracking-wide">
                  Billing & Settlement
                </h3>
                <span className="px-2.5 py-0.5 rounded-lg bg-stone-100 text-stone-700 text-xs font-bold border border-stone-200">
                  Bill #{order.billNumber}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300 uppercase">
                  {order.orderType === 'takeaway' ? 'Take Away' : 'Dine In'}
                </span>
              </div>
              <p className="text-xs text-stone-500 font-medium mt-0.5">Order Sequence #{order.orderNumber}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-2xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left Column: Items and Calculation */}
          <div className="md:col-span-5 flex flex-col space-y-3 bg-[#FAF7F2] p-4 rounded-2xl border border-amber-900/10">
            <h4 className="text-xs font-brand font-bold text-stone-700 uppercase tracking-wider">Itemized Summary</h4>

            {/* Order Items List */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs py-1 border-b border-stone-200/80">
                  <div className="pr-2">
                    <div className="font-bold text-stone-900">{item.name}</div>
                    <div className="text-[11px] text-stone-500 font-mono">
                      {formatCurrency(item.price, settings.currencySymbol)} × {item.quantity}
                    </div>
                  </div>
                  <div className="font-bold text-stone-900 shrink-0 font-mono">
                    {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                  </div>
                </div>
              ))}
            </div>

            {/* Discounts Inputs */}
            {!isSettled && (
              <div className="pt-2 border-t border-stone-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600 font-medium">Discount:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDiscountType('percentage')}
                      className={`px-2 py-1 rounded-lg text-xs font-bold transition ${discountType === 'percentage' ? 'bg-amber-700 text-white' : 'bg-white text-stone-600 border border-stone-200'}`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType('flat')}
                      className={`px-2 py-1 rounded-lg text-xs font-bold transition ${discountType === 'flat' ? 'bg-amber-700 text-white' : 'bg-white text-stone-600 border border-stone-200'}`}
                    >
                      {settings.currencySymbol}
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={discountValue || ''}
                      onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-16 px-2.5 py-1 text-right text-xs bg-white border border-stone-200 rounded-lg text-stone-900 font-bold focus:outline-none focus:border-amber-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Amount Breakdown */}
            <div className="pt-2 border-t border-stone-200 text-xs space-y-1 text-stone-600 font-medium">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono font-bold text-stone-800">{formatCurrency(subtotal, settings.currencySymbol)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount ({discountValue}{discountType === 'percentage' ? '%' : ''})</span>
                  <span className="font-mono font-bold">-{formatCurrency(discountAmount, settings.currencySymbol)}</span>
                </div>
              )}
              {parcelCharge > 0 && (
                <div className="flex justify-between text-amber-900 font-semibold">
                  <span>Parcel Packaging</span>
                  <span className="font-mono font-bold">+{formatCurrency(parcelCharge, settings.currencySymbol)}</span>
                </div>
              )}
              {settings.enableTax && (
                <div className="flex justify-between text-stone-600">
                  <span>GST ({settings.taxRate}%)</span>
                  <span className="font-mono font-bold">+{formatCurrency(taxAmount, settings.currencySymbol)}</span>
                </div>
              )}
              {settings.enableServiceCharge && (
                <div className="flex justify-between text-stone-600">
                  <span>Service Charge ({settings.serviceChargeRate}%)</span>
                  <span className="font-mono font-bold">+{formatCurrency(serviceChargeAmount, settings.currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t border-stone-200 text-stone-900 font-bold text-sm">
                <span className="font-brand uppercase tracking-wider">Final Amount:</span>
                <span className="text-xl text-amber-900 font-black font-mono">
                  {formatCurrency(grandTotal, settings.currencySymbol)}
                </span>
              </div>
            </div>

            {/* Customer Details */}
            <div className="pt-2 border-t border-stone-200 space-y-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name (Optional)"
                disabled={isSettled}
                className="w-full px-3 py-1.5 text-xs bg-white border border-stone-200 rounded-xl text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-600"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (for WhatsApp Bill)"
                disabled={isSettled}
                className="w-full px-3 py-1.5 text-xs bg-white border border-stone-200 rounded-xl text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          {/* Right Column: Payment & Settlement Controls */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-4">
            {!isSettled ? (
              <>
                {/* Payment Mode Selector */}
                <div>
                  <label className="text-xs font-brand font-bold text-stone-700 uppercase tracking-wider mb-2 block">
                    Select Payment Method
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'cash', label: 'Cash', icon: Banknote },
                      { id: 'upi', label: 'UPI QR', icon: QrCode },
                      { id: 'card', label: 'Card/POS', icon: CreditCard },
                      { id: 'due', label: 'Credit/Tab', icon: Clock }
                    ].map((mode) => {
                      const Icon = mode.icon;
                      const isSelected = paymentMethod === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setPaymentMethod(mode.id as PaymentMethod)}
                          className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all text-xs font-bold ${
                            isSelected
                              ? 'bg-amber-700 text-white border-amber-700 shadow-sm'
                              : 'bg-stone-50 border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                          }`}
                        >
                          <Icon className="w-5 h-5 mb-1" />
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mode Specific Dynamic Area */}
                <div className="bg-[#FAF7F2] p-4 rounded-2xl border border-amber-900/10 flex-1 flex flex-col justify-center">
                  {/* CASH CALCULATOR */}
                  {paymentMethod === 'cash' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-stone-600 font-medium">
                        <span>Cash Received from customer:</span>
                        <span className="font-mono font-bold text-stone-900">
                          {formatCurrency(tenderedNum, settings.currencySymbol)}
                        </span>
                      </div>
                      <input
                        type="number"
                        min="0"
                        value={cashTendered}
                        onChange={(e) => setCashTendered(e.target.value)}
                        className="w-full text-center text-2xl font-black bg-white border border-stone-200 rounded-2xl py-2.5 text-stone-900 font-mono focus:outline-none focus:border-amber-600 shadow-xs"
                      />
                      {/* Quick Tender Suggestions */}
                      <div className="flex gap-2 justify-center flex-wrap">
                        {[grandTotal, Math.ceil(grandTotal / 50) * 50, Math.ceil(grandTotal / 100) * 100, 500].map((amt, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleQuickCash(amt)}
                            className="px-3 py-1 text-xs font-bold rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 shadow-xs font-mono"
                          >
                            {formatCurrency(amt, settings.currencySymbol)}
                          </button>
                        ))}
                      </div>
                      {/* Change Return Box */}
                      <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-800">Return Change:</span>
                        <span className="text-lg font-black text-emerald-900 font-mono">
                          {formatCurrency(changeToReturn, settings.currencySymbol)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* UPI QR CODE */}
                  {paymentMethod === 'upi' && (
                    <div className="flex flex-col items-center justify-center text-center space-y-2">
                      <p className="text-xs font-bold text-stone-700">Scan QR Code to Pay</p>
                      <div className="p-2.5 bg-white rounded-2xl shadow-sm border border-stone-200 inline-block">
                        <img
                          src={generateUpiQrUrl(settings.upiVpa, settings.upiPayeeName, grandTotal, order.billNumber)}
                          alt="UPI QR Code"
                          className="w-32 h-32 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <p className="text-xs text-amber-900 font-mono font-bold">
                        {settings.upiVpa} • {formatCurrency(grandTotal, settings.currencySymbol)}
                      </p>
                      <p className="text-[11px] text-stone-500">Works with Google Pay, PhonePe, Paytm & BHIM UPI</p>
                    </div>
                  )}

                  {/* CARD PAYMENT */}
                  {paymentMethod === 'card' && (
                    <div className="text-center py-4 space-y-2">
                      <CreditCard className="w-10 h-10 text-amber-800 mx-auto" />
                      <p className="text-xs font-bold text-stone-800">
                        Swipe/Tap card on POS machine for{' '}
                        <strong className="text-amber-900">{formatCurrency(grandTotal, settings.currencySymbol)}</strong>
                      </p>
                    </div>
                  )}

                  {/* DUE / TAB */}
                  {paymentMethod === 'due' && (
                    <div className="text-center py-3 space-y-1.5">
                      <Clock className="w-8 h-8 text-amber-800 mx-auto" />
                      <p className="text-xs font-bold text-amber-900">Customer Credit / Running Tab</p>
                      <p className="text-[11px] text-stone-500">
                        This order amount will be recorded under customer due ledger and accounted in EOD reports.
                      </p>
                    </div>
                  )}
                </div>

                {/* Settle Action Buttons */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSettle(true, 'bluetooth')}
                      className="py-3 rounded-2xl bg-amber-700 hover:bg-amber-800 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <Bluetooth className="w-4 h-4" />
                      Settle & BT Print
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSettle(true, 'browser')}
                      className="py-3 rounded-2xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-800 font-bold text-xs flex items-center justify-center gap-2 border border-stone-300 transition"
                    >
                      <Printer className="w-4 h-4" />
                      Settle & Slip Print
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSettle(false)}
                    className="w-full py-2.5 rounded-2xl bg-white hover:bg-stone-50 text-stone-600 hover:text-stone-900 text-xs font-semibold border border-stone-200 transition"
                  >
                    Settle Without Print
                  </button>
                </div>
              </>
            ) : (
              /* Already Settled State */
              <div className="flex-1 flex flex-col justify-center items-center text-center space-y-4 py-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-emerald-500 text-emerald-700 flex items-center justify-center shadow-sm">
                  <Check className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-brand font-bold text-stone-900 uppercase">Bill Settled Successfully!</h3>
                  <p className="text-xs text-stone-600 mt-1 font-medium">
                    Payment of {formatCurrency(settledOrder.totalAmount, settings.currencySymbol)} collected via{' '}
                    <strong className="text-emerald-800 uppercase">{settledOrder.paymentMethod}</strong>
                  </p>
                </div>

                {/* Post Settlement Actions */}
                <div className="grid grid-cols-2 gap-2.5 w-full pt-2">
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
                    className="flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-white hover:bg-stone-50 text-stone-700 text-xs font-bold border border-stone-300 transition shadow-xs"
                  >
                    <Printer className="w-4 h-4" />
                    Reprint Bill
                  </button>

                  <a
                    href={generateWhatsAppBillLink(settledOrder, settings, customerPhone)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-xs"
                  >
                    <Share2 className="w-4 h-4" />
                    WhatsApp Bill
                  </a>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold transition shadow-sm mt-2"
                >
                  Done & Close
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
