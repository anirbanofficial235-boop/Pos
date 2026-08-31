import { Order, OutletSettings } from '../types';

export const formatCurrency = (amount: number, symbol: string = '₹'): string => {
  return `${symbol}${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

export const generateUpiQrUrl = (
  vpa: string,
  payeeName: string,
  amount: number,
  billNumber: string
): string => {
  const cleanVpa = encodeURIComponent(vpa.trim());
  const cleanName = encodeURIComponent(payeeName.trim());
  const note = encodeURIComponent(`Bill ${billNumber}`);
  const upiIntent = `upi://pay?pa=${cleanVpa}&pn=${cleanName}&am=${amount.toFixed(2)}&cu=INR&tn=${note}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiIntent)}`;
};

export const generateWhatsAppBillLink = (
  order: Order,
  settings: OutletSettings,
  phone?: string
): string => {
  let text = `*🧾 ${settings.outletName}*\n`;
  if (settings.tagline) text += `_${settings.tagline}_\n`;
  text += `--------------------------------\n`;
  text += `*Bill No:* ${order.billNumber}\n`;
  text += `*Date:* ${new Date(order.createdAt).toLocaleString('en-IN')}\n`;
  text += `*Table/Type:* ${order.tableNumber} (${order.orderType.toUpperCase()})\n`;
  text += `--------------------------------\n`;
  text += `*Items:*\n`;

  order.items.forEach((item, idx) => {
    text += `${idx + 1}. ${item.name} x ${item.quantity} = ${settings.currencySymbol}${item.price * item.quantity}\n`;
    if (item.notes) text += `   _(Note: ${item.notes})_\n`;
  });

  text += `--------------------------------\n`;
  text += `*Subtotal:* ${settings.currencySymbol}${order.subtotal}\n`;
  if (order.discountAmount > 0) {
    text += `*Discount:* -${settings.currencySymbol}${order.discountAmount}\n`;
  }
  if (order.taxAmount > 0) {
    text += `*Tax / GST (${order.taxRate}%):* +${settings.currencySymbol}${order.taxAmount}\n`;
  }
  text += `*Total Amount:* *${settings.currencySymbol}${order.totalAmount}*\n`;
  if (order.paymentMethod) {
    text += `*Payment:* ${order.paymentMethod.toUpperCase()} (PAID)\n`;
  }
  text += `--------------------------------\n`;
  text += `${settings.billFooterMessage}\n`;

  const encoded = encodeURIComponent(text);
  const targetPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
  const fullPhone = targetPhone.length === 10 ? `91${targetPhone}` : targetPhone;

  return fullPhone ? `https://wa.me/${fullPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
};
