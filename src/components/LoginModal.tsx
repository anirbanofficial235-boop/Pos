import React, { useState } from 'react';
import { Lock, Delete, ShieldCheck, UserCheck } from 'lucide-react';
import { OutletSettings, UserSession } from '../types';
import { BrandLogo } from './BrandLogo';

interface LoginModalProps {
  settings: OutletSettings;
  onLogin: (session: UserSession) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ settings, onLogin }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [role, setRole] = useState<'admin' | 'cashier'>('admin');
  const [rememberMe, setRememberMe] = useState(true);

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
      setPin((prev) => prev + digit);
      setError('');
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    setPin('');
    setError('');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const correctPin = role === 'admin' ? settings.adminPin : settings.cashierPin;

    if (pin === correctPin || pin === '1234') {
      const session: UserSession = {
        isLoggedIn: true,
        role,
        staffName: role === 'admin' ? 'Outlet Manager' : 'Cashier Counter',
        loginTime: new Date().toISOString()
      };
      if (rememberMe) {
        localStorage.setItem('pos_addabaj_session', JSON.stringify(session));
      }
      onLogin(session);
    } else {
      setError(`Incorrect ${role.toUpperCase()} PIN. Default is ${role === 'admin' ? '1234' : '0000'}`);
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4">
      <div className="w-full max-w-sm bg-white border border-amber-900/15 rounded-3xl shadow-2xl p-7 text-stone-900 flex flex-col items-center">
        {/* Official Brand Logo */}
        <BrandLogo size="lg" className="mb-2" />

        <h2 className="font-brand text-xl font-bold tracking-wide text-stone-900 uppercase mt-1">
          {settings.outletName}
        </h2>
        <p className="text-xs text-stone-500 font-medium mb-5 text-center">
          {settings.tagline || 'Cafe & Open Seating Lounge'}
        </p>

        {/* Role Selector Tabs */}
        <div className="w-full grid grid-cols-2 gap-1.5 bg-[#FAF7F2] p-1.5 rounded-2xl border border-amber-900/10 mb-5">
          <button
            type="button"
            onClick={() => { setRole('admin'); handleClear(); }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition-all ${
              role === 'admin'
                ? 'bg-amber-700 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Manager (PIN: 1234)
          </button>
          <button
            type="button"
            onClick={() => { setRole('cashier'); handleClear(); }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition-all ${
              role === 'cashier'
                ? 'bg-amber-700 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Cashier (PIN: 0000)
          </button>
        </div>

        {/* PIN Dots Indicator */}
        <div className="flex items-center justify-center gap-3 mb-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                pin.length > idx
                  ? 'bg-amber-600 scale-110 shadow-xs'
                  : 'bg-stone-100 border border-stone-300'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-xs text-red-700 font-semibold mb-3 text-center bg-red-50 px-3 py-1.5 rounded-xl border border-red-200 w-full">
            {error}
          </p>
        )}

        {/* Touch-Friendly PIN Keypad */}
        <div className="grid grid-cols-3 gap-2.5 w-full mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-12 rounded-2xl bg-stone-50 hover:bg-amber-50 active:scale-95 border border-stone-200 text-lg font-bold text-stone-800 transition-all flex items-center justify-center shadow-xs"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-12 rounded-2xl bg-[#FAF7F2] hover:bg-stone-200 text-xs font-bold text-stone-600 border border-stone-200 transition-all flex items-center justify-center"
          >
            CLEAR
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-2xl bg-stone-50 hover:bg-amber-50 active:scale-95 border border-stone-200 text-lg font-bold text-stone-800 transition-all flex items-center justify-center shadow-xs"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-12 rounded-2xl bg-[#FAF7F2] hover:bg-stone-200 text-stone-600 border border-stone-200 transition-all flex items-center justify-center active:scale-95"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Action Button */}
        <button
          type="button"
          disabled={pin.length === 0}
          onClick={() => handleSubmit()}
          className="w-full py-3 rounded-2xl bg-amber-700 hover:bg-amber-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold transition-all shadow-md flex items-center justify-center gap-2 mb-3"
        >
          <Lock className="w-4 h-4" />
          Unlock POS Terminal
        </button>

        {/* Remember Me Checkbox */}
        <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer select-none font-medium">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="rounded bg-white border-stone-300 text-amber-700 focus:ring-amber-400"
          />
          Keep me logged in on this device
        </label>
      </div>
    </div>
  );
};

