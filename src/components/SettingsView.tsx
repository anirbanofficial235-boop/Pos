import React, { useState } from 'react';
import { 
  Settings, Store, Percent, Lock, Download, 
  Upload, CheckCircle2, AlertCircle, Save, Trash2, RotateCcw, ShieldAlert, X
} from 'lucide-react';
import { OutletSettings } from '../types';
import { StorageService } from '../lib/storage';

interface SettingsViewProps {
  settings: OutletSettings;
  onSaveSettings: (settings: OutletSettings) => void;
  onClearSalesData: () => void;
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onClearSalesData,
  onResetAllData
}) => {
  const [formData, setFormData] = useState<OutletSettings>(settings);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<'clear_sales' | 'factory_reset' | null>(null);
  const [actionSuccessNotice, setActionSuccessNotice] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleExportJSON = () => {
    const jsonStr = StorageService.exportAllDataJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `the_addabaj_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const ok = StorageService.importAllDataJSON(text);
        if (ok) {
          setImportStatus('Backup data restored successfully! Reloading...');
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        } else {
          setImportStatus('Failed to parse backup file. Please ensure it is a valid POS Addabaj JSON.');
        }
      } catch (err) {
        setImportStatus('Error importing file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6 bg-[#FAF7F2] min-h-[calc(100vh-100px)]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-amber-900/10 bg-white p-5 rounded-3xl shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-brand font-bold text-xl text-stone-900 uppercase tracking-wide">Outlet Settings & Security</h2>
            <p className="text-xs text-stone-500 font-medium">Configure brand profile, UPI payments, taxes, PIN security & offline backups</p>
          </div>
        </div>

        {savedSuccess && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-2xl animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            Settings Saved
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Outlet Profile */}
        <div className="bg-white border border-amber-900/10 rounded-3xl p-6 space-y-4 shadow-xs">
          <h3 className="font-brand font-bold text-sm text-stone-900 uppercase flex items-center gap-2">
            <Store className="w-4 h-4 text-amber-800" />
            Outlet Information & Branding
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Outlet Name</label>
              <input
                type="text"
                required
                value={formData.outletName}
                onChange={(e) => setFormData({ ...formData, outletName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Tagline / Slogan</label>
              <input
                type="text"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                placeholder="e.g. Traditional Tea & Street Bites"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Phone / Mobile Number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>
            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* 2. UPI Digital QR Payments */}
        <div className="bg-white border border-amber-900/10 rounded-3xl p-6 space-y-4 shadow-xs">
          <h3 className="font-brand font-bold text-sm text-stone-900 uppercase flex items-center gap-2">
            <Percent className="w-4 h-4 text-emerald-700" />
            UPI Digital QR Settings (For Instant Customer Payment)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-stone-600 font-semibold mb-1 block">UPI VPA ID (e.g. name@upi / phone@oksbi)</label>
              <input
                type="text"
                value={formData.upiVpa}
                onChange={(e) => setFormData({ ...formData, upiVpa: e.target.value })}
                placeholder="addabaj@oksbi"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white font-mono"
              />
            </div>
            <div>
              <label className="text-stone-600 font-semibold mb-1 block">UPI Payee Business Name</label>
              <input
                type="text"
                value={formData.upiPayeeName}
                onChange={(e) => setFormData({ ...formData, upiPayeeName: e.target.value })}
                placeholder="The Addabaj"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* 3. Taxes, Service Charges & Parcel Packaging */}
        <div className="bg-white border border-amber-900/10 rounded-3xl p-6 space-y-4 shadow-xs">
          <h3 className="font-brand font-bold text-sm text-stone-900 uppercase flex items-center gap-2">
            <Percent className="w-4 h-4 text-amber-800" />
            Taxes (GST), Service Charge & Packaging
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-amber-900/10 flex items-center justify-between">
              <div>
                <span className="font-bold text-stone-900 block">Enable GST Tax on Bills</span>
                <span className="text-[11px] text-stone-500 font-medium">Apply tax rate to order subtotals</span>
              </div>
              <input
                type="checkbox"
                checked={formData.enableTax}
                onChange={(e) => setFormData({ ...formData, enableTax: e.target.checked })}
                className="w-4 h-4 rounded text-amber-700 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="text-stone-600 font-semibold mb-1 block">GST Tax Rate (%)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={formData.taxRate}
                onChange={(e) => setFormData({ ...formData, taxRate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-amber-900/10 flex items-center justify-between">
              <div>
                <span className="font-bold text-stone-900 block">Enable Service Charge</span>
                <span className="text-[11px] text-stone-500 font-medium">Standard restaurant service charge</span>
              </div>
              <input
                type="checkbox"
                checked={formData.enableServiceCharge}
                onChange={(e) => setFormData({ ...formData, enableServiceCharge: e.target.checked })}
                className="w-4 h-4 rounded text-amber-700 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Service Charge Rate (%)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={formData.serviceChargeRate}
                onChange={(e) => setFormData({ ...formData, serviceChargeRate: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Takeaway Parcel Charge ({formData.currencySymbol})</label>
              <input
                type="number"
                min="0"
                step="1"
                value={formData.takeawayParcelCharge || 10}
                onChange={(e) => setFormData({ ...formData, takeawayParcelCharge: parseFloat(e.target.value) || 0 })}
                placeholder="10"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Bill Footer Tagline</label>
              <input
                type="text"
                value={formData.billFooterMessage || ''}
                onChange={(e) => setFormData({ ...formData, billFooterMessage: e.target.value })}
                placeholder="Thank you for visiting The Addabaj!"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* 4. PIN Security & Roles */}
        <div className="bg-white border border-amber-900/10 rounded-3xl p-6 space-y-4 shadow-xs">
          <h3 className="font-brand font-bold text-sm text-stone-900 uppercase flex items-center gap-2">
            <Lock className="w-4 h-4 text-purple-700" />
            Security & Terminal Passcodes
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Manager / Admin PIN (Default: 1234)</label>
              <input
                type="password"
                maxLength={6}
                value={formData.adminPin}
                onChange={(e) => setFormData({ ...formData, adminPin: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white font-mono text-center text-sm"
              />
            </div>
            <div>
              <label className="text-stone-600 font-semibold mb-1 block">Cashier Staff PIN (Default: 0000)</label>
              <input
                type="password"
                maxLength={6}
                value={formData.cashierPin}
                onChange={(e) => setFormData({ ...formData, cashierPin: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white font-mono text-center text-sm"
              />
            </div>
          </div>
        </div>

        {/* Save Settings Button */}
        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition active:scale-95"
        >
          <Save className="w-4 h-4" />
          Save All Settings
        </button>
      </form>

      {/* 5. Complete Data Export / Import & Backup */}
      <div className="bg-white border border-amber-900/10 rounded-3xl p-6 space-y-4 shadow-xs">
        <h3 className="font-brand font-bold text-sm text-stone-900 uppercase flex items-center gap-2">
          <Download className="w-4 h-4 text-blue-700" />
          Offline Data Backup & Migration (Free & Secure)
        </h3>
        <p className="text-xs text-stone-500 font-medium">
          Export your complete sales history, menu, and EOD reports to a standalone JSON file. You can restore this file on any Android device or browser anytime.
        </p>

        {importStatus && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700" />
            <span>{importStatus}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={handleExportJSON}
            className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-bold border border-stone-200 transition"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            Download Complete JSON Backup
          </button>

          <label className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-bold border border-stone-200 transition cursor-pointer">
            <Upload className="w-4 h-4 text-blue-700" />
            <span>Restore Backup JSON</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportJSON}
              className="hidden"
            />
          </label>
        </div>

        {/* Complete Source Code ZIP Download */}
        <div className="pt-3 border-t border-amber-900/10">
          <a
            href="/addabaj-pos-source.zip"
            download="the-addabaj-cafe-pos-source.zip"
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-amber-900 hover:bg-amber-950 text-amber-50 text-xs font-bold shadow-xs transition active:scale-95"
          >
            <Download className="w-4 h-4 text-amber-300" />
            <span>Download Complete Application Source Code (.ZIP)</span>
          </a>
          <p className="text-[11px] text-stone-500 text-center mt-1.5 font-medium">
            Contains all frontend code, assets, icons, and package configuration ready for GitHub or Android Studio APK builds.
          </p>
        </div>
      </div>

      {/* 6. Database Memory & Reset Controls for Real Work Use */}
      <div className="bg-white border border-red-900/20 rounded-3xl p-6 space-y-4 shadow-xs">
        <div>
          <h3 className="font-brand font-bold text-sm text-red-900 uppercase flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-red-600" />
            Database Clean-up & Production Reset
          </h3>
          <p className="text-xs text-stone-500 font-medium mt-1">
            After finishing app testing, use these controls to wipe all test sales records, reset invoice numbers back to #0001, and leave the app completely clean for real shop operations.
          </p>
        </div>

        {actionSuccessNotice && (
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{actionSuccessNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Action 1: Wipe test sales only */}
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col justify-between space-y-3">
            <div>
              <span className="font-bold text-xs text-stone-900 block">Wipe All Test Sales & Reset Bill Sequence</span>
              <span className="text-[11px] text-stone-500 block mt-1">
                Deletes all live/completed orders and EOD Z-reports. Resets invoice sequence back to #0001 and KOT to #201. Your custom menu and settings remain intact.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setConfirmModal('clear_sales')}
              className="w-full py-2.5 rounded-xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Test Sales & Start Fresh</span>
            </button>
          </div>

          {/* Action 2: Complete Factory Reset */}
          <div className="p-4 rounded-2xl bg-red-50/60 border border-red-200 flex flex-col justify-between space-y-3">
            <div>
              <span className="font-bold text-xs text-red-900 block">Complete Factory Reset</span>
              <span className="text-[11px] text-red-700/80 block mt-1">
                Wipes all orders, reports, restores default blackboard menu, and resets all outlet settings and passwords back to clean initial state.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setConfirmModal('factory_reset')}
              className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Factory Reset App</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 border border-stone-200 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2 text-red-600 font-bold text-sm uppercase">
                <ShieldAlert className="w-5 h-5" />
                <span>Confirm Database Action</span>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="p-1 rounded-xl hover:bg-stone-100 text-stone-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-stone-700 leading-relaxed font-medium">
                {confirmModal === 'clear_sales' ? (
                  <>
                    Are you sure you want to <strong>wipe all test sales records</strong>?
                    <br /><br />
                    • All live & completed orders will be erased.
                    <br />
                    • All archived EOD reports will be erased.
                    <br />
                    • Invoice numbering will reset back to <strong>#0001</strong>.
                    <br />
                    • Menu dishes and cafe settings will be preserved.
                  </>
                ) : (
                  <>
                    Are you sure you want to perform a <strong>full factory reset</strong>?
                    <br /><br />
                    • All sales, reports, custom menu items, and outlet settings will be restored to initial defaults.
                  </>
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmModal === 'clear_sales') {
                    onClearSalesData();
                    setActionSuccessNotice('All test sales wiped! Next bill is #0001. System is ready for real customers.');
                  } else {
                    onResetAllData();
                    setActionSuccessNotice('App reset to clean factory defaults.');
                  }
                  setConfirmModal(null);
                  setTimeout(() => setActionSuccessNotice(null), 5000);
                }}
                className={`py-2.5 rounded-xl text-white text-xs font-bold transition shadow-xs ${
                  confirmModal === 'clear_sales'
                    ? 'bg-stone-900 hover:bg-black'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                Confirm & Wipe
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

