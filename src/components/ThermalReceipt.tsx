import React from 'react';
import { Order, KOT, OutletSettings, DailyEODReport } from '../types';
import { generateUpiQrUrl } from '../lib/formatters';

interface ThermalReceiptProps {
  order?: Order | null;
  kot?: KOT | null;
  eodReport?: DailyEODReport | null;
  settings: OutletSettings;
}

export const ThermalReceipt: React.FC<ThermalReceiptProps> = ({
  order,
  kot,
  eodReport,
  settings
}) => {
  if (!order && !kot && !eodReport) return null;

  return (
    <div id="thermal-print-container" className="hidden print:block font-mono text-black text-xs leading-tight bg-white p-2 max-w-[280px] mx-auto">
      {/* 1. If Printing KOT */}
      {kot && (
        <div className="space-y-1 text-center">
          <div className="text-sm font-black uppercase tracking-wider border-b-2 border-black pb-1">
            *** KITCHEN ORDER TICKET ***
          </div>
          <div className="text-base font-extrabold flex justify-between pt-1">
            <span>TOKEN: #{kot.kotNumber}</span>
            <span>{kot.orderType === 'dine_in' ? 'DINE IN' : 'TAKE AWAY'}</span>
          </div>
          <div className="flex justify-between text-[11px] border-b border-black pb-1">
            <span>TYPE: {kot.orderType === 'dine_in' ? 'DINE IN' : 'TAKE AWAY'}</span>
            <span>{new Date(kot.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>

          <div className="pt-2 text-left space-y-2">
            {kot.items.map((item, idx) => (
              <div key={idx} className="border-b border-dashed border-gray-400 pb-1">
                <div className="flex justify-between font-bold text-sm">
                  <span>{item.name}</span>
                  <span className="text-base font-black">x {item.quantity}</span>
                </div>
                {item.notes && (
                  <div className="text-[11px] font-semibold italic text-gray-800">
                    &gt;&gt; Note: {item.notes}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-3 text-center font-bold text-[11px] border-t-2 border-black">
            -- THE ADDABAJ KITCHEN --
          </div>
        </div>
      )}

      {/* 2. If Printing Customer Bill */}
      {order && !kot && !eodReport && (
        <div className="space-y-1">
          {/* Header */}
          <div className="text-center pb-1">
            <h1 className="text-base font-extrabold tracking-tight">{settings.outletName}</h1>
            {settings.tagline && <p className="text-[10px] text-gray-700">{settings.tagline}</p>}
            {settings.address && <p className="text-[10px]">{settings.address}</p>}
            {settings.phone && <p className="text-[10px]">Ph: {settings.phone}</p>}
            {settings.enableTax && settings.gstin && <p className="text-[10px]">GSTIN: {settings.gstin}</p>}
            {settings.fssaiNumber && <p className="text-[10px]">FSSAI: {settings.fssaiNumber}</p>}
          </div>

          <div className="border-t border-b border-black py-1 text-[11px]">
            <div className="flex justify-between font-bold">
              <span>Bill: {order.billNumber}</span>
              <span>{order.orderType === 'dine_in' ? 'DINE IN' : 'TAKE AWAY'}</span>
            </div>
            <div className="flex justify-between text-gray-700">
              <span>{new Date(order.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
              <span>TOKEN #{order.orderNumber}</span>
            </div>
            {order.customerName && (
              <div>Cust: {order.customerName} {order.customerPhone ? `(${order.customerPhone})` : ''}</div>
            )}
          </div>

          {/* Table of Items */}
          <table className="w-full text-left my-2 text-xs">
            <thead>
              <tr className="border-b border-black text-[10px] font-bold">
                <th className="py-1">ITEM</th>
                <th className="py-1 text-center">QTY</th>
                <th className="py-1 text-right">AMT</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, idx) => (
                <tr key={idx} className="border-b border-dashed border-gray-300">
                  <td className="py-1 pr-1 font-medium">
                    {item.name}
                    {item.notes && <div className="text-[9px] text-gray-600">({item.notes})</div>}
                  </td>
                  <td className="py-1 text-center font-bold align-top">{item.quantity}</td>
                  <td className="py-1 text-right font-medium align-top">
                    {settings.currencySymbol}{item.price * item.quantity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Calculations */}
          <div className="border-t border-black pt-1 space-y-0.5 text-[11px]">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{settings.currencySymbol}{order.subtotal.toFixed(2)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between">
                <span>Discount ({order.discountValue}{order.discountType === 'percentage' ? '%' : ''}):</span>
                <span>-{settings.currencySymbol}{order.discountAmount.toFixed(2)}</span>
              </div>
            )}
            {order.taxAmount > 0 && (
              <div className="flex justify-between">
                <span>GST ({order.taxRate}%):</span>
                <span>+{settings.currencySymbol}{order.taxAmount.toFixed(2)}</span>
              </div>
            )}
            {order.serviceChargeAmount > 0 && (
              <div className="flex justify-between">
                <span>Service Charge ({order.serviceChargeRate}%):</span>
                <span>+{settings.currencySymbol}{order.serviceChargeAmount.toFixed(2)}</span>
              </div>
            )}
            {order.parcelCharge && order.parcelCharge > 0 && (
              <div className="flex justify-between">
                <span>Parcel Charge (Takeaway):</span>
                <span>+{settings.currencySymbol}{order.parcelCharge.toFixed(2)}</span>
              </div>
            )}

            <div className="border-t-2 border-b-2 border-black py-1.5 my-1 flex justify-between text-sm font-extrabold">
              <span>GRAND TOTAL:</span>
              <span>{settings.currencySymbol}{order.totalAmount.toFixed(2)}</span>
            </div>

            {order.paymentMethod && (
              <div className="flex justify-between text-[11px] font-bold">
                <span>Payment: {order.paymentMethod.toUpperCase()}</span>
                <span>PAID</span>
              </div>
            )}

            {order.amountReceived && order.paymentMethod === 'cash' && (
              <div className="text-[10px] text-gray-700 flex justify-between">
                <span>Cash: {settings.currencySymbol}{order.amountReceived}</span>
                <span>Change: {settings.currencySymbol}{order.changeReturned || 0}</span>
              </div>
            )}
          </div>

          {/* QR Code for Instant UPI Pay */}
          {settings.upiVpa && (
            <div className="pt-2 text-center flex flex-col items-center">
              <p className="text-[10px] font-bold mb-1">Scan to Pay via UPI (PhonePe / GPay / Paytm)</p>
              <img
                src={generateUpiQrUrl(settings.upiVpa, settings.upiPayeeName, order.totalAmount, order.billNumber)}
                alt="UPI QR Code"
                className="w-28 h-28 mx-auto border border-gray-400 p-1"
                referrerPolicy="no-referrer"
              />
              <p className="text-[9px] text-gray-600 mt-0.5">{settings.upiVpa}</p>
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 text-center border-t border-dashed border-black mt-2">
            <p className="font-medium text-[10px]">{settings.billFooterMessage}</p>
            <p className="text-[9px] text-gray-500 mt-1">*** The Addabaj POS ***</p>
          </div>
        </div>
      )}

      {/* 3. If Printing Daily EOD Z-Report */}
      {eodReport && !order && !kot && (
        <div className="space-y-1">
          <div className="text-center border-b-2 border-black pb-1">
            <h1 className="text-sm font-black uppercase">DAILY EOD Z-REPORT</h1>
            <p className="text-xs font-bold">{settings.outletName}</p>
            <p className="text-[10px]">Date: {eodReport.date} | Closed: {new Date(eodReport.closedAt).toLocaleTimeString()}</p>
          </div>

          <div className="py-2 space-y-1 text-xs border-b border-black">
            <div className="flex justify-between">
              <span>Total Orders:</span>
              <span className="font-bold">{eodReport.totalOrders}</span>
            </div>
            <div className="flex justify-between">
              <span>Gross Sales:</span>
              <span>{settings.currencySymbol}{eodReport.grossSales.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Total Discounts:</span>
              <span>-{settings.currencySymbol}{eodReport.totalDiscounts.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>GST Taxes:</span>
              <span>+{settings.currencySymbol}{eodReport.totalTaxes.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-black text-sm border-t border-black pt-1">
              <span>NET SALES:</span>
              <span>{settings.currencySymbol}{eodReport.totalRevenue.toFixed(2)}</span>
            </div>
          </div>

          <div className="py-1 text-xs border-b border-black">
            <p className="font-bold text-[10px] uppercase text-gray-800 mb-1">Payment Breakdown</p>
            <div className="flex justify-between">
              <span>Cash:</span>
              <span>{settings.currencySymbol}{eodReport.cashSales}</span>
            </div>
            <div className="flex justify-between">
              <span>UPI / QR:</span>
              <span>{settings.currencySymbol}{eodReport.upiSales}</span>
            </div>
            <div className="flex justify-between">
              <span>Card:</span>
              <span>{settings.currencySymbol}{eodReport.cardSales}</span>
            </div>
            {eodReport.dueSales > 0 && (
              <div className="flex justify-between">
                <span>Due / Tab:</span>
                <span>{settings.currencySymbol}{eodReport.dueSales}</span>
              </div>
            )}
          </div>

          <div className="py-1 text-xs">
            <p className="font-bold text-[10px] uppercase text-gray-800 mb-1">Top Selling Items</p>
            {eodReport.topSellingItems.slice(0, 5).map((item, idx) => (
              <div key={idx} className="flex justify-between text-[10px]">
                <span>{idx + 1}. {item.name} ({item.quantity}x)</span>
                <span>{settings.currencySymbol}{item.revenue}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center text-[9px] border-t border-black">
            <p>End of Business Day Audit</p>
          </div>
        </div>
      )}
    </div>
  );
};
