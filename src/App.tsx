import React, { useState, useEffect } from 'react';
import { 
  MenuItem, Order, KOT, OutletSettings, UserSession, DailyEODReport 
} from './types';
import { StorageService } from './lib/storage';
import { BluetoothPrinterService } from './lib/bluetoothPrinter';
import { Navbar } from './components/Navbar';
import { POSView } from './components/POSView';
import { RunningOrdersView } from './components/RunningOrdersView';
import { KDSView } from './components/KDSView';
import { DailySalesView } from './components/DailySalesView';
import { AnalyticsView } from './components/AnalyticsView';
import { MenuManagerView } from './components/MenuManagerView';
import { SettingsView } from './components/SettingsView';
import { LoginModal } from './components/LoginModal';
import { BluetoothPrinterModal } from './components/BluetoothPrinterModal';
import { BillingView } from './components/BillingView';
import { ThermalReceipt } from './components/ThermalReceipt';

export default function App() {
  // 1. Storage & Global App State
  const [settings, setSettings] = useState<OutletSettings>(() => StorageService.getSettings());
  const [menu, setMenu] = useState<MenuItem[]>(() => StorageService.getMenu());
  const [orders, setOrders] = useState<Order[]>(() => StorageService.getOrders());
  const [eodReports, setEodReports] = useState<DailyEODReport[]>(() => StorageService.getEODReports());
  const [session, setSession] = useState<UserSession>(() => StorageService.getSession());

  // 2. Navigation & Views
  const [currentView, setCurrentView] = useState<'pos' | 'running' | 'kds' | 'daily' | 'analytics' | 'menu' | 'settings' | 'billing'>('pos');
  const [isBluetoothModalOpen, setIsBluetoothModalOpen] = useState(false);
  const [isBluetoothConnected, setIsBluetoothConnected] = useState(false);
  const [connectedDeviceName, setConnectedDeviceName] = useState<string>('');

  // 3. Billing & Print Triggers
  const [billingOrder, setBillingOrder] = useState<Order | null>(null);
  const [editingOrderForPOS, setEditingOrderForPOS] = useState<Order | null>(null);
  const [thermalPrintData, setThermalPrintData] = useState<{
    order?: Order | null;
    kot?: KOT | null;
    eodReport?: DailyEODReport | null;
  }>({});

  // 4. Fullscreen State
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    StorageService.saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    StorageService.saveMenu(menu);
  }, [menu]);

  useEffect(() => {
    StorageService.saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    StorageService.saveEODReports(eodReports);
  }, [eodReports]);

  // Order Placement Handler (From POS)
  const handlePlaceOrder = async (order: Order, printKOT: boolean) => {
    setOrders((prev) => {
      const idx = prev.findIndex((o) => o.id === order.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = order;
        return updated;
      }
      return [order, ...prev];
    });

    // If auto KOT printing is enabled and Bluetooth is connected
    if (printKOT && order.kots && order.kots.length > 0) {
      const latestKot = order.kots[order.kots.length - 1];
      if (settings.autoPrintKOTOnOrder && isBluetoothConnected) {
        const bytes = BluetoothPrinterService.generateKotEscPos(latestKot, settings);
        await BluetoothPrinterService.sendRawCommands(bytes);
      }
    }
  };

  // Settle Order Handler
  const handleSettleOrder = (settledOrder: Order) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === settledOrder.id ? settledOrder : o))
    );
  };

  // Add items to existing running table order
  const handleAddItemsToOrder = (order: Order) => {
    setEditingOrderForPOS(order);
    setCurrentView('pos');
  };

  // KOT Status Update from Kitchen
  const handleUpdateKOTStatus = (orderId: string, kotId: string, newStatus: KOT['status']) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          const updatedKots = order.kots?.map((k) =>
            k.id === kotId ? { ...k, status: newStatus } : k
          );
          return { ...order, kots: updatedKots };
        }
        return order;
      })
    );
  };

  // EOD Report Generation
  const handleGenerateEOD = (report: DailyEODReport) => {
    setEodReports((prev) => [report, ...prev]);
  };

  // Trigger Print (Direct Bluetooth ESC/POS or Browser Thermal Slip)
  const handleTriggerPrint = async (
    target: { order?: Order; kot?: KOT; eodReport?: DailyEODReport },
    mode: 'bluetooth' | 'browser'
  ) => {
    if (mode === 'bluetooth' && isBluetoothConnected) {
      let bytes: Uint8Array | null = null;
      if (target.order) bytes = BluetoothPrinterService.generateBillEscPos(target.order, settings);
      else if (target.kot) bytes = BluetoothPrinterService.generateKotEscPos(target.kot, settings);
      else if (target.eodReport) bytes = BluetoothPrinterService.generateEodEscPos(target.eodReport, settings);

      if (bytes) {
        await BluetoothPrinterService.sendRawCommands(bytes);
        return;
      }
    }

    // Fallback or explicit Browser Thermal Print
    setThermalPrintData(target);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  // Fullscreen Handler
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Reset & Memory Wipe Handlers
  const handleClearSalesData = () => {
    StorageService.saveOrders([]);
    StorageService.saveEODReports([]);
    StorageService.clearActiveDraft();
    localStorage.setItem('the_addabaj_bill_seq_counter', '0');
    localStorage.setItem('the_addabaj_last_kot_num', '200');
    setOrders([]);
    setEodReports([]);
    setBillingOrder(null);
    setEditingOrderForPOS(null);
  };

  const handleResetAllData = () => {
    StorageService.resetToDefault();
    setSettings(StorageService.getSettings());
    setMenu(StorageService.getMenu());
    setOrders(StorageService.getOrders());
    setEodReports(StorageService.getEODReports());
    setBillingOrder(null);
    setEditingOrderForPOS(null);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900 font-sans flex flex-col selection:bg-amber-700 selection:text-white">
      {/* 1. Persistent Login PIN Modal */}
      {!session.isLoggedIn && (
        <LoginModal
          settings={settings}
          onLogin={(newSession) => setSession(newSession)}
        />
      )}

      {/* 2. Top Header Navigation */}
      <Navbar
        currentView={currentView}
        onChangeView={(v) => {
          setEditingOrderForPOS(null);
          setCurrentView(v);
        }}
        settings={settings}
        session={session}
        orders={orders}
        billingOrder={billingOrder}
        isBluetoothConnected={isBluetoothConnected}
        connectedDeviceName={connectedDeviceName}
        onOpenBluetoothModal={() => setIsBluetoothModalOpen(true)}
        onLockSession={() => {
          const locked: UserSession = { ...session, isLoggedIn: false };
          setSession(locked);
          StorageService.saveSession(locked);
        }}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* 3. Main Views Container */}
      <main className="flex-1">
        {/* Full-Page Integrated Billing View (Freely togglable between tabs) */}
        {currentView === 'billing' && billingOrder ? (
          <BillingView
            order={billingOrder}
            settings={settings}
            isBluetoothConnected={isBluetoothConnected}
            onBackToPOS={() => {
              setBillingOrder(null);
              setCurrentView('pos');
            }}
            onAddItemsToOrder={(order) => {
              setEditingOrderForPOS(order);
              setBillingOrder(null);
              setCurrentView('pos');
            }}
            onSettleOrder={handleSettleOrder}
            onTriggerPrint={(order, mode) => handleTriggerPrint({ order }, mode)}
          />
        ) : (
          <>
            {currentView === 'pos' && (
              <POSView
                menu={menu}
                settings={settings}
                activeOrders={orders}
                editingOrder={editingOrderForPOS}
                onPlaceOrder={handlePlaceOrder}
                onOpenBillingForOrder={(order) => {
                  setBillingOrder(order);
                  setCurrentView('billing');
                }}
                onCancelEditingOrder={() => setEditingOrderForPOS(null)}
                onNavigateToMenuManager={() => setCurrentView('menu')}
              />
            )}

            {currentView === 'running' && (
              <RunningOrdersView
                orders={orders}
                settings={settings}
                onSelectOrderForBilling={(order) => {
                  setBillingOrder(order);
                  setCurrentView('billing');
                }}
                onAddItemsToOrder={handleAddItemsToOrder}
                onPrintInterimBill={(order) => handleTriggerPrint({ order }, 'browser')}
                onUpdateKOTStatus={handleUpdateKOTStatus}
              />
            )}

            {currentView === 'kds' && (
              <KDSView
                orders={orders}
                settings={settings}
                isBluetoothConnected={isBluetoothConnected}
                onUpdateKOTStatus={handleUpdateKOTStatus}
                onTriggerKOTPrint={(kot, mode) => handleTriggerPrint({ kot }, mode)}
                onOpenBillingForOrder={(order) => {
                  setBillingOrder(order);
                  setCurrentView('billing');
                }}
                onAddItemsToOrder={(order) => {
                  setEditingOrderForPOS(order);
                  setCurrentView('pos');
                }}
              />
            )}

            {currentView === 'daily' && (
              <DailySalesView
                orders={orders}
                eodReports={eodReports}
                settings={settings}
                isBluetoothConnected={isBluetoothConnected}
                onGenerateEOD={handleGenerateEOD}
                onTriggerEODPrint={(report, mode) => handleTriggerPrint({ eodReport: report }, mode)}
              />
            )}

            {currentView === 'analytics' && (
              <AnalyticsView
                orders={orders}
                eodReports={eodReports}
                settings={settings}
                onStartNewOrder={() => {
                  setEditingOrderForPOS(null);
                  setCurrentView('pos');
                }}
              />
            )}

            {currentView === 'menu' && (
              <MenuManagerView
                menu={menu}
                settings={settings}
                onSaveMenu={(newMenu) => setMenu(newMenu)}
              />
            )}

            {currentView === 'settings' && (
              <SettingsView
                settings={settings}
                onSaveSettings={(newSettings) => setSettings(newSettings)}
                onClearSalesData={handleClearSalesData}
                onResetAllData={handleResetAllData}
              />
            )}
          </>
        )}
      </main>


      {/* 4. Bluetooth Thermal Printer Setup Modal */}
      <BluetoothPrinterModal
        isOpen={isBluetoothModalOpen}
        onClose={() => setIsBluetoothModalOpen(false)}
        settings={settings}
        onUpdateSettings={(newSettings) => setSettings(newSettings)}
        isPrinterConnected={isBluetoothConnected}
        connectedDeviceName={connectedDeviceName}
        onConnectionChange={(connected, name) => {
          setIsBluetoothConnected(connected);
          setConnectedDeviceName(name || '');
        }}
      />

      {/* 5. Invisible Dedicated Thermal Receipt for Browser Window.print() */}
      <ThermalReceipt
        order={thermalPrintData.order}
        kot={thermalPrintData.kot}
        eodReport={thermalPrintData.eodReport}
        settings={settings}
      />
    </div>
  );
}
