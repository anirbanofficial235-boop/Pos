import React, { useState } from 'react';
import { Bluetooth, Printer, CheckCircle2, AlertCircle, RefreshCw, X, Radio } from 'lucide-react';
import { BluetoothPrinterService } from '../lib/bluetoothPrinter';
import { OutletSettings } from '../types';

interface BluetoothPrinterModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: OutletSettings;
  onUpdateSettings: (settings: OutletSettings) => void;
  isPrinterConnected: boolean;
  connectedDeviceName: string;
  onConnectionChange: (connected: boolean, name?: string) => void;
}

export const BluetoothPrinterModal: React.FC<BluetoothPrinterModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  isPrinterConnected,
  connectedDeviceName,
  onConnectionChange
}) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const isBluetoothSupported = BluetoothPrinterService.isBluetoothSupported();

  const handleConnect = async () => {
    setIsConnecting(true);
    setStatusMessage('Scanning for nearby Bluetooth thermal printers...');
    setErrorMessage(null);

    const result = await BluetoothPrinterService.connect();
    setIsConnecting(false);

    if (result.success && result.deviceName) {
      onConnectionChange(true, result.deviceName);
      setStatusMessage(`Connected to ${result.deviceName} successfully!`);
    } else {
      setErrorMessage(result.error || 'Failed to connect. Please ensure Bluetooth is enabled.');
      setStatusMessage(null);
    }
  };

  const handleDisconnect = async () => {
    await BluetoothPrinterService.disconnect();
    onConnectionChange(false, '');
    setStatusMessage('Printer disconnected.');
  };

  const handleTestPrint = async () => {
    if (!isPrinterConnected) {
      // If no BT printer is connected, show instant sample browser print simulation
      window.print();
      return;
    }

    const testOrder: any = {
      id: 'test-print',
      orderNumber: 999,
      billNumber: 'TEST-001',
      orderType: 'dine_in',
      items: [
        { itemId: 't1', name: 'Kulhad Masala Chai', price: 20, quantity: 2, isVeg: true, category: 'Hot Chai' },
        { itemId: 't2', name: 'Chicken Egg Roll', price: 80, quantity: 1, isVeg: false, category: 'Rolls' }
      ],
      subtotal: 120,
      discountAmount: 0,
      taxAmount: 0,
      serviceChargeAmount: 0,
      totalAmount: 120,
      paymentMethod: 'cash',
      amountReceived: 150,
      changeReturned: 30,
      createdAt: new Date().toISOString()
    };

    const bytes = BluetoothPrinterService.generateBillEscPos(testOrder, settings);
    const result = await BluetoothPrinterService.sendRawCommands(bytes);

    if (result.success) {
      setStatusMessage('Test receipt sent to Bluetooth thermal printer!');
    } else {
      setErrorMessage(result.error || 'Test print failed to send.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4">
      <div className="w-full max-w-md bg-white border border-amber-900/15 rounded-3xl shadow-2xl overflow-hidden text-stone-900 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-900/10 bg-[#FAF7F2]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300">
              <Bluetooth className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-brand font-bold text-stone-900 text-sm uppercase">Bluetooth Thermal Printer</h3>
              <p className="text-xs text-stone-500 font-medium">Pair ESC/POS 58mm or 80mm wireless printer</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-stone-400 hover:text-stone-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {!isBluetoothSupported && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold mb-0.5">Web Bluetooth Note</p>
                <p className="text-stone-600">
                  Web Bluetooth is supported in Chrome & Edge (Android & Desktop). In other browsers, standard <strong>Browser Thermal Print</strong> fallback will be used.
                </p>
              </div>
            </div>
          )}

          {/* Connection Status Card */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${
            isPrinterConnected
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-[#FAF7F2] border-amber-900/10 text-stone-600'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${
                isPrinterConnected ? 'bg-emerald-600 animate-pulse' : 'bg-stone-400'
              }`} />
              <div>
                <p className="text-xs font-bold text-stone-900">
                  {isPrinterConnected ? connectedDeviceName || 'Connected' : 'Printer Disconnected'}
                </p>
                <p className="text-[11px] text-stone-500 font-medium">
                  {isPrinterConnected ? 'Ready for instant KOT & Billing' : 'Not paired with hardware'}
                </p>
              </div>
            </div>

            {isPrinterConnected ? (
              <button
                type="button"
                onClick={handleDisconnect}
                className="px-3.5 py-1.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-800 text-xs font-bold border border-red-300 transition"
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnect}
                disabled={isConnecting}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white text-xs font-bold transition shadow-xs"
              >
                {isConnecting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Bluetooth className="w-3.5 h-3.5" />}
                {isConnecting ? 'Searching...' : 'Pair Printer'}
              </button>
            )}
          </div>

          {statusMessage && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Paper Width Config */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-700 font-brand uppercase">Thermal Roll Size</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, printerPaperWidth: '58mm' })}
                className={`flex items-center justify-between p-3.5 rounded-2xl border text-xs font-medium transition ${
                  settings.printerPaperWidth === '58mm'
                    ? 'bg-amber-100 border-amber-400 text-amber-900 font-bold'
                    : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                }`}
              >
                <div className="text-left">
                  <div className="font-bold">58mm (2-Inch)</div>
                  <div className="text-[10px] text-stone-500 font-normal">Portable Mini Thermal</div>
                </div>
                <Radio className={`w-4 h-4 ${settings.printerPaperWidth === '58mm' ? 'text-amber-800' : 'text-stone-400'}`} />
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, printerPaperWidth: '80mm' })}
                className={`flex items-center justify-between p-3.5 rounded-2xl border text-xs font-medium transition ${
                  settings.printerPaperWidth === '80mm'
                    ? 'bg-amber-100 border-amber-400 text-amber-900 font-bold'
                    : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                }`}
              >
                <div className="text-left">
                  <div className="font-bold">80mm (3-Inch)</div>
                  <div className="text-[10px] text-stone-500 font-normal">Standard Countertop</div>
                </div>
                <Radio className={`w-4 h-4 ${settings.printerPaperWidth === '80mm' ? 'text-amber-800' : 'text-stone-400'}`} />
              </button>
            </div>
          </div>

          {/* Auto Print Preferences */}
          <div className="space-y-2 pt-3 border-t border-stone-100">
            <label className="flex items-center justify-between text-xs text-stone-700 font-medium cursor-pointer">
              <span>Auto-print KOT on order submit</span>
              <input
                type="checkbox"
                checked={settings.autoPrintKOTOnOrder}
                onChange={(e) => onUpdateSettings({ ...settings, autoPrintKOTOnOrder: e.target.checked })}
                className="rounded text-amber-700 focus:ring-amber-500"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-stone-700 font-medium cursor-pointer">
              <span>Auto-print Customer Bill on settle</span>
              <input
                type="checkbox"
                checked={settings.autoPrintBillOnSettle}
                onChange={(e) => onUpdateSettings({ ...settings, autoPrintBillOnSettle: e.target.checked })}
                className="rounded text-amber-700 focus:ring-amber-500"
              />
            </label>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleTestPrint}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white hover:bg-stone-100 text-stone-800 text-xs font-bold border border-stone-200 transition shadow-xs"
          >
            <Printer className="w-4 h-4 text-stone-600" />
            Send Test Print
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
