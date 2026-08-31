import { Order, KOT, OutletSettings, DailyEODReport } from '../types';

export class BluetoothPrinterService {
  private static device: any = null;
  private static server: any = null;
  private static characteristic: any = null;
  private static isConnected: boolean = false;
  private static connectedDeviceName: string = '';

  // Common Bluetooth Thermal Printer Service and Characteristic UUIDs
  private static readonly PRINTER_SERVICES = [
    '000018f0-0000-1000-8000-00805f9b34fb', // Standard ESC/POS
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // PosBank / Generic
    '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC Bluetooth
    '0000ff00-0000-1000-8000-00805f9b34fb',
    '0000ae00-0000-1000-8000-00805f9b34fb',
    '0000ffe0-0000-1000-8000-00805f9b34fb', // HC-05 / HM-10 / MPT-II
  ];

  static isBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  static getStatus(): { isConnected: boolean; deviceName: string } {
    return {
      isConnected: this.isConnected,
      deviceName: this.connectedDeviceName
    };
  }

  static async connect(): Promise<{ success: boolean; deviceName?: string; error?: string }> {
    if (!this.isBluetoothSupported()) {
      return {
        success: false,
        error: 'Web Bluetooth is not supported on this browser. Use Google Chrome or Edge on Android / PC.'
      };
    }

    try {
      const nav = navigator as any;
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: this.PRINTER_SERVICES
      });

      if (!device) {
        return { success: false, error: 'No Bluetooth device selected' };
      }

      device.addEventListener('gattserverdisconnected', this.onDisconnected.bind(this));

      const server = await device.gatt.connect();
      this.device = device;
      this.server = server;
      this.connectedDeviceName = device.name || 'Bluetooth Thermal Printer';

      // Find suitable writable characteristic
      let foundCharacteristic = null;
      for (const serviceUuid of this.PRINTER_SERVICES) {
        try {
          const service = await server.getPrimaryService(serviceUuid);
          const characteristics = await service.getCharacteristics();
          for (const char of characteristics) {
            if (char.properties.write || char.properties.writeWithoutResponse) {
              foundCharacteristic = char;
              break;
            }
          }
          if (foundCharacteristic) break;
        } catch {
          // Continue scanning services
        }
      }

      // If specific services not found, look for any available service with write properties
      if (!foundCharacteristic) {
        try {
          const services = await server.getPrimaryServices();
          for (const service of services) {
            const characteristics = await service.getCharacteristics();
            for (const char of characteristics) {
              if (char.properties.write || char.properties.writeWithoutResponse) {
                foundCharacteristic = char;
                break;
              }
            }
            if (foundCharacteristic) break;
          }
        } catch (e) {
          console.warn('Fallback service scan failed', e);
        }
      }

      if (!foundCharacteristic) {
        return {
          success: false,
          error: 'Connected to device, but no ESC/POS print write channel was found.'
        };
      }

      this.characteristic = foundCharacteristic;
      this.isConnected = true;

      return {
        success: true,
        deviceName: this.connectedDeviceName
      };
    } catch (error: any) {
      console.error('Bluetooth connection failed:', error);
      return {
        success: false,
        error: error?.message || 'Bluetooth connection was cancelled or failed.'
      };
    }
  }

  static async disconnect(): Promise<void> {
    if (this.device && this.device.gatt.connected) {
      await this.device.gatt.disconnect();
    }
    this.onDisconnected();
  }

  private static onDisconnected() {
    this.isConnected = false;
    this.connectedDeviceName = '';
    this.characteristic = null;
    this.server = null;
    this.device = null;
  }

  /**
   * Sends raw ESC/POS binary buffer to the connected Bluetooth thermal printer
   */
  static async sendRawCommands(bytes: Uint8Array): Promise<{ success: boolean; error?: string }> {
    if (!this.isConnected || !this.characteristic) {
      return { success: false, error: 'Bluetooth printer is not connected.' };
    }

    try {
      // Chunk transmission to avoid BLE MTU overflow (usually max 20-100 bytes per chunk)
      const chunkSize = 100;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        const chunk = bytes.slice(i, i + chunkSize);
        if (this.characteristic.writeValueWithoutResponse) {
          await this.characteristic.writeValueWithoutResponse(chunk);
        } else {
          await this.characteristic.writeValue(chunk);
        }
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
      return { success: true };
    } catch (error: any) {
      console.error('Print sending failed:', error);
      return { success: false, error: error.message || 'Failed to transmit data to printer.' };
    }
  }

  /**
   * Generate ESC/POS byte commands for a Customer Bill
   */
  static generateBillEscPos(order: Order, settings: OutletSettings): Uint8Array {
    const is80mm = settings.printerPaperWidth === '80mm';
    const width = is80mm ? 48 : 32;

    const ESC = 0x1b;
    const GS = 0x1d;

    const buffer: number[] = [];

    const addText = (text: string) => {
      for (let i = 0; i < text.length; i++) {
        buffer.push(text.charCodeAt(i));
      }
    };

    const addLine = (text: string = '') => {
      addText(text + '\n');
    };

    const padRow = (left: string, right: string, totalWidth: number): string => {
      const spaceNeeded = totalWidth - left.length - right.length;
      if (spaceNeeded <= 0) return left + ' ' + right;
      return left + ' '.repeat(spaceNeeded) + right;
    };

    // ESC/POS Commands
    buffer.push(ESC, 0x40); // Init
    buffer.push(ESC, 0x61, 0x01); // Center Align

    // Double Size Bold Header
    buffer.push(GS, 0x21, 0x11);
    addLine(settings.outletName);
    buffer.push(GS, 0x21, 0x00); // Normal Size

    if (settings.tagline) addLine(settings.tagline);
    if (settings.address) addLine(settings.address);
    if (settings.phone) addLine('Phone: ' + settings.phone);
    if (settings.gstin && settings.enableTax) addLine('GSTIN: ' + settings.gstin);
    if (settings.fssaiNumber) addLine('FSSAI: ' + settings.fssaiNumber);

    buffer.push(ESC, 0x61, 0x00); // Left Align
    addLine('-'.repeat(width));
    addLine(padRow(`Bill: ${order.billNumber}`, `Table: ${order.tableNumber}`, width));
    const formattedDate = new Date(order.createdAt).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
    addLine(padRow(`Date: ${formattedDate}`, `Type: ${order.orderType.toUpperCase()}`, width));
    if (order.customerName) addLine(`Customer: ${order.customerName}`);
    addLine('-'.repeat(width));

    // Table Header
    buffer.push(ESC, 0x45, 0x01); // Bold ON
    if (is80mm) {
      addLine(padRow('ITEM NAME                  QTY   PRICE', 'TOTAL', width));
    } else {
      addLine(padRow('ITEM               QTY    AMT', '', width));
    }
    buffer.push(ESC, 0x45, 0x00); // Bold OFF
    addLine('-'.repeat(width));

    // Items
    order.items.forEach((item) => {
      const itemTotal = `${settings.currencySymbol}${item.price * item.quantity}`;
      const name = item.name.length > (is80mm ? 26 : 18) ? item.name.substring(0, is80mm ? 24 : 16) + '..' : item.name;
      const lineLeft = `${name} x${item.quantity}`;
      addLine(padRow(lineLeft, itemTotal, width));
      if (item.notes) {
        addLine(`  * ${item.notes}`);
      }
    });

    addLine('-'.repeat(width));

    // Summary
    addLine(padRow('Subtotal:', `${settings.currencySymbol}${order.subtotal.toFixed(2)}`, width));
    if (order.discountAmount > 0) {
      addLine(padRow(`Discount (${order.discountValue}${order.discountType === 'percentage' ? '%' : ''}):`, `-${settings.currencySymbol}${order.discountAmount.toFixed(2)}`, width));
    }
    if (order.taxAmount > 0) {
      addLine(padRow(`GST (${order.taxRate}%):`, `${settings.currencySymbol}${order.taxAmount.toFixed(2)}`, width));
    }
    if (order.serviceChargeAmount > 0) {
      addLine(padRow(`Service Charge (${order.serviceChargeRate}%):`, `${settings.currencySymbol}${order.serviceChargeAmount.toFixed(2)}`, width));
    }

    addLine('-'.repeat(width));
    buffer.push(GS, 0x21, 0x11); // Double size
    buffer.push(ESC, 0x45, 0x01); // Bold ON
    addLine(padRow('GRAND TOTAL:', `${settings.currencySymbol}${order.totalAmount.toFixed(2)}`, Math.floor(width / 2)));
    buffer.push(GS, 0x21, 0x00);
    buffer.push(ESC, 0x45, 0x00);

    addLine('-'.repeat(width));
    if (order.paymentMethod) {
      addLine(padRow(`Payment: ${order.paymentMethod.toUpperCase()}`, `Status: PAID`, width));
      if (order.amountReceived && order.paymentMethod === 'cash') {
        addLine(padRow('Cash Tendered:', `${settings.currencySymbol}${order.amountReceived}`, width));
        addLine(padRow('Change Returned:', `${settings.currencySymbol}${order.changeReturned || 0}`, width));
      }
    }

    buffer.push(ESC, 0x61, 0x01); // Center Align
    addLine('\n' + (settings.billFooterMessage || 'Thank you! Visit again.'));
    addLine('Powered by POS Addabaj\n');

    // Feed & Cut
    buffer.push(0x0a, 0x0a, 0x0a);
    buffer.push(GS, 0x56, 0x41, 0x03);

    return new Uint8Array(buffer);
  }

  /**
   * Generate ESC/POS byte commands for a Kitchen Order Ticket (KOT)
   */
  static generateKotEscPos(kot: KOT, settings: OutletSettings): Uint8Array {
    const is80mm = settings.printerPaperWidth === '80mm';
    const width = is80mm ? 48 : 32;

    const ESC = 0x1b;
    const GS = 0x1d;
    const buffer: number[] = [];

    const addText = (text: string) => {
      for (let i = 0; i < text.length; i++) buffer.push(text.charCodeAt(i));
    };
    const addLine = (text: string = '') => addText(text + '\n');
    const padRow = (left: string, right: string, totalWidth: number): string => {
      const spaceNeeded = totalWidth - left.length - right.length;
      if (spaceNeeded <= 0) return left + ' ' + right;
      return left + ' '.repeat(spaceNeeded) + right;
    };

    buffer.push(ESC, 0x40); // Init
    buffer.push(ESC, 0x61, 0x01); // Center Align

    // KOT Header
    buffer.push(GS, 0x21, 0x11);
    addLine('** KITCHEN TICKET (KOT) **');
    buffer.push(GS, 0x21, 0x00);

    buffer.push(ESC, 0x61, 0x00); // Left
    addLine('='.repeat(width));
    buffer.push(GS, 0x21, 0x11);
    addLine(padRow(`TOKEN: #${kot.kotNumber}`, `${kot.tableNumber}`, Math.floor(width / 2)));
    buffer.push(GS, 0x21, 0x00);
    addLine(padRow(`Type: ${kot.orderType.toUpperCase()}`, new Date(kot.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), width));
    addLine('='.repeat(width));

    // Items
    buffer.push(ESC, 0x45, 0x01); // Bold ON
    kot.items.forEach((item) => {
      const line = `${item.name}`;
      const qtyStr = `[ ${item.quantity} ]`;
      addLine(padRow(line, qtyStr, width));
      if (item.notes) {
        buffer.push(ESC, 0x45, 0x00);
        addLine(`  >>> NOTE: ${item.notes}`);
        buffer.push(ESC, 0x45, 0x01);
      }
      addLine('- '.repeat(Math.floor(width / 2)));
    });
    buffer.push(ESC, 0x45, 0x00);

    addLine('\n' + '='.repeat(width));
    buffer.push(ESC, 0x61, 0x01);
    addLine('>> READY FOR COOKING <<\n\n\n');
    buffer.push(GS, 0x56, 0x41, 0x03);

    return new Uint8Array(buffer);
  }

  /**
   * Generate ESC/POS for End of Day (EOD) Z-Report
   */
  static generateEodEscPos(report: DailyEODReport, settings: OutletSettings): Uint8Array {
    const is80mm = settings.printerPaperWidth === '80mm';
    const width = is80mm ? 48 : 32;

    const ESC = 0x1b;
    const GS = 0x1d;
    const buffer: number[] = [];

    const addText = (text: string) => {
      for (let i = 0; i < text.length; i++) buffer.push(text.charCodeAt(i));
    };
    const addLine = (text: string = '') => addText(text + '\n');
    const padRow = (left: string, right: string, totalWidth: number): string => {
      const spaceNeeded = totalWidth - left.length - right.length;
      if (spaceNeeded <= 0) return left + ' ' + right;
      return left + ' '.repeat(spaceNeeded) + right;
    };

    buffer.push(ESC, 0x40);
    buffer.push(ESC, 0x61, 0x01);
    buffer.push(GS, 0x21, 0x11);
    addLine('DAILY EOD REPORT (Z-REPORT)');
    buffer.push(GS, 0x21, 0x00);
    addLine(settings.outletName);
    addLine(`Date: ${report.date} | Closed: ${new Date(report.closedAt).toLocaleTimeString()}`);
    buffer.push(ESC, 0x61, 0x00);
    addLine('='.repeat(width));

    addLine(padRow('Total Orders:', `${report.totalOrders}`, width));
    addLine(padRow('Gross Sales:', `${settings.currencySymbol}${report.grossSales.toFixed(2)}`, width));
    addLine(padRow('Discounts:', `-${settings.currencySymbol}${report.totalDiscounts.toFixed(2)}`, width));
    addLine(padRow('Taxes Collected:', `${settings.currencySymbol}${report.totalTaxes.toFixed(2)}`, width));
    addLine('-'.repeat(width));
    buffer.push(GS, 0x21, 0x11);
    addLine(padRow('NET REVENUE:', `${settings.currencySymbol}${report.totalRevenue.toFixed(2)}`, Math.floor(width / 2)));
    buffer.push(GS, 0x21, 0x00);
    addLine('='.repeat(width));

    addLine('PAYMENT MODES:');
    addLine(padRow('  Cash Sales:', `${settings.currencySymbol}${report.cashSales}`, width));
    addLine(padRow('  UPI / QR Sales:', `${settings.currencySymbol}${report.upiSales}`, width));
    addLine(padRow('  Card Sales:', `${settings.currencySymbol}${report.cardSales}`, width));
    if (report.dueSales > 0) addLine(padRow('  Due / Credit:', `${settings.currencySymbol}${report.dueSales}`, width));
    addLine('-'.repeat(width));

    addLine('TOP HERO SELLING ITEMS:');
    report.topSellingItems.slice(0, 5).forEach((item, idx) => {
      addLine(padRow(`${idx + 1}. ${item.name} (${item.quantity}x)`, `${settings.currencySymbol}${item.revenue}`, width));
    });

    addLine('\n' + '='.repeat(width));
    buffer.push(ESC, 0x61, 0x01);
    addLine('End of Day Audit Complete\n\n\n');
    buffer.push(GS, 0x56, 0x41, 0x03);

    return new Uint8Array(buffer);
  }
}
