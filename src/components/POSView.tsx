import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, Plus, Minus, Trash2, Edit3, ShoppingBag, Utensils, 
  Send, Receipt, ArrowLeft, Package, Sparkles, CheckCircle2, SlidersHorizontal, BookOpen
} from 'lucide-react';
import { MenuItem, Order, OrderItem, OutletSettings, OrderType, KOT, DraftOrderBackup } from '../types';
import { formatCurrency } from '../lib/formatters';
import { StorageService } from '../lib/storage';

interface POSViewProps {
  menu: MenuItem[];
  settings: OutletSettings;
  activeOrders: Order[];
  editingOrder: Order | null;
  onPlaceOrder: (order: Order, printKOT: boolean) => void;
  onOpenBillingForOrder: (order: Order) => void;
  onCancelEditingOrder: () => void;
  onNavigateToMenuManager?: () => void;
}

export const POSView: React.FC<POSViewProps> = ({
  menu,
  settings,
  activeOrders,
  editingOrder,
  onPlaceOrder,
  onOpenBillingForOrder,
  onCancelEditingOrder,
  onNavigateToMenuManager
}) => {
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [vegFilter, setVegFilter] = useState<'all' | 'veg' | 'non-veg'>('all');

  // Active Cart State
  const [cartItems, setCartItems] = useState<OrderItem[]>(() => {
    if (editingOrder) {
      return editingOrder.items.map((item) => ({ ...item }));
    }
    const draft = StorageService.getActiveDraft();
    if (draft && draft.items.length > 0) {
      return draft.items;
    }
    return [];
  });
  
  // Strictly 2 options: 'dine_in' and 'takeaway' (Open seating area - no table numbers needed)
  const [orderType, setOrderType] = useState<OrderType>(editingOrder?.orderType || 'dine_in');
  
  // Per-item parcel charge toggle
  const [isParcelChargeEnabled, setIsParcelChargeEnabled] = useState<boolean>(
    editingOrder ? (editingOrder.parcelCharge > 0) : true
  );
  
  const [customerName, setCustomerName] = useState<string>(editingOrder?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState<string>(editingOrder?.customerPhone || '');
  const [discountType, setDiscountType] = useState<'percentage' | 'flat'>(editingOrder?.discountType || 'percentage');
  const [discountValue, setDiscountValue] = useState<number>(editingOrder?.discountValue || 0);

  // KOT Sent Feedback Notification state
  const [kotSentNotice, setKotSentNotice] = useState<{ kotNum: number; order: Order; message?: string } | null>(null);

  // Custom Item Modal State
  const [showCustomItemModal, setShowCustomItemModal] = useState(false);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');

  // Item Note Modal State
  const [activeNoteItemIndex, setActiveNoteItemIndex] = useState<number | null>(null);
  const [itemNoteText, setItemNoteText] = useState('');

  // Check if editing an already settled order (Scenario 1)
  const isSettledOrder = Boolean(
    editingOrder &&
    ((editingOrder.previouslyPaidAmount && editingOrder.previouslyPaidAmount > 0) ||
      editingOrder.status === 'completed')
  );
  const previouslyPaidAmount = editingOrder
    ? (editingOrder.previouslyPaidAmount || (editingOrder.status === 'completed' ? editingOrder.totalAmount : 0))
    : 0;

  // Original items map for incremental change detection
  const originalItemQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    if (editingOrder) {
      editingOrder.items.forEach((item) => {
        map.set(item.itemId, (map.get(item.itemId) || 0) + item.quantity);
      });
    }
    return map;
  }, [editingOrder]);

  const originalSubtotal = useMemo(() => {
    if (!editingOrder) return 0;
    return editingOrder.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [editingOrder]);

  // Sync cart when editingOrder prop updates
  useEffect(() => {
    if (editingOrder) {
      setCartItems(editingOrder.items.map((item) => ({ ...item })));
      setOrderType(editingOrder.orderType || 'dine_in');
      setIsParcelChargeEnabled(editingOrder.parcelCharge > 0);
      setCustomerName(editingOrder.customerName || '');
      setCustomerPhone(editingOrder.customerPhone || '');
      setDiscountType(editingOrder.discountType || 'percentage');
      setDiscountValue(editingOrder.discountValue || 0);
    }
  }, [editingOrder]);

  // Auto-save active cart draft for Crash Recovery (only for new orders)
  useEffect(() => {
    if (!editingOrder) {
      if (cartItems.length > 0) {
        const draft: DraftOrderBackup = {
          savedAt: new Date().toISOString(),
          orderType,
          tableNumber: orderType === 'dine_in' ? 'Dine-In' : 'Takeaway',
          items: cartItems,
          customerName,
          customerPhone,
          discountType,
          discountValue
        };
        StorageService.saveActiveDraft(draft);
      } else {
        StorageService.clearActiveDraft();
      }
    }
  }, [cartItems, orderType, customerName, customerPhone, discountType, discountValue, editingOrder]);

  // Unique categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    menu.forEach((item) => set.add(item.category));
    return ['All', ...Array.from(set)];
  }, [menu]);

  // Filtered Live Menu Items
  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      if (!item.isAvailable) return false;

      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.shortCode && item.shortCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesVeg =
        vegFilter === 'all' ||
        (vegFilter === 'veg' && item.isVeg) ||
        (vegFilter === 'non-veg' && !item.isVeg);

      return matchesSearch && matchesCategory && matchesVeg;
    });
  }, [menu, searchQuery, selectedCategory, vegFilter]);

  // Total quantity of items in cart
  const totalItemQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const perItemParcelRate = settings.takeawayParcelCharge || 10;

  // Cart Calculations
  const currentSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  
  // Scenario 1: Settled Order modification (customer adds 1 or 2 more items)
  // As requested: "The billing will show the payable as the difference between new total and the amount already paid.
  // And for this billing will not add gst or service charges as those are already added and paid by the customer once."
  const additionalItemsSubtotal = isSettledOrder && previouslyPaidAmount > 0
    ? Math.max(0, currentSubtotal - originalSubtotal)
    : 0;

  let discountAmount = 0;
  let taxableAmount = 0;
  let serviceChargeRate = 0;
  let serviceChargeAmount = 0;
  let taxRate = 0;
  let taxAmount = 0;
  let parcelCharge = 0;
  let grandTotal = 0;
  let netPayableNow = 0;

  if (isSettledOrder && previouslyPaidAmount > 0) {
    // Scenario 1
    grandTotal = previouslyPaidAmount + additionalItemsSubtotal;
    netPayableNow = additionalItemsSubtotal;
    serviceChargeAmount = editingOrder?.serviceChargeAmount || 0;
    taxAmount = editingOrder?.taxAmount || 0;
    parcelCharge = editingOrder?.parcelCharge || 0;
    taxRate = editingOrder?.taxRate || 0;
    serviceChargeRate = editingOrder?.serviceChargeRate || 0;
  } else {
    // Scenario 2: Unsettled order / New order
    if (discountType === 'percentage') {
      discountAmount = Math.round((currentSubtotal * Math.min(100, Math.max(0, discountValue))) / 100);
    } else {
      discountAmount = Math.min(currentSubtotal, Math.max(0, discountValue));
    }
    taxableAmount = Math.max(0, currentSubtotal - discountAmount);

    serviceChargeRate = settings.enableServiceCharge ? (settings.serviceChargeRate || 0) : 0;
    serviceChargeAmount = settings.enableServiceCharge ? Math.round((taxableAmount * serviceChargeRate) / 100) : 0;

    taxRate = settings.enableTax ? (settings.taxRate || 0) : 0;
    taxAmount = settings.enableTax ? Math.round((taxableAmount * taxRate) / 100) : 0;

    parcelCharge = (orderType === 'takeaway' && isParcelChargeEnabled)
      ? (perItemParcelRate * totalItemQuantity)
      : 0;

    grandTotal = Math.max(0, taxableAmount + serviceChargeAmount + parcelCharge + taxAmount);
    netPayableNow = grandTotal;
  }

  // Cart Handlers - Strictly adds exactly 1 item per single click
  const handleAddToCart = (e: React.MouseEvent, item: MenuItem) => {
    e.preventDefault();
    e.stopPropagation();
    if (!item.isAvailable) return;

    setCartItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.itemId === item.id);
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + 1
        };
        return updated;
      } else {
        return [
          ...prev,
          {
            itemId: item.id,
            name: item.name,
            price: item.price,
            quantity: 1,
            isVeg: item.isVeg,
            category: item.category,
            kotPrinted: false
          }
        ];
      }
    });
  };

  const handleUpdateQuantity = (e: React.MouseEvent, index: number, delta: number) => {
    e.preventDefault();
    e.stopPropagation();
    setCartItems((prev) => {
      const updated = [...prev];
      const newQty = updated[index].quantity + delta;
      if (newQty <= 0) {
        updated.splice(index, 1);
      } else {
        updated[index] = {
          ...updated[index],
          quantity: newQty
        };
      }
      return updated;
    });
  };

  const handleRemoveItem = (e: React.MouseEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddCustomItem = () => {
    const price = parseFloat(customItemPrice);
    if (!customItemName.trim() || isNaN(price) || price < 0) return;

    setCartItems((prev) => [
      ...prev,
      {
        itemId: `custom-${Date.now()}`,
        name: customItemName.trim(),
        price,
        quantity: 1,
        isVeg: true,
        category: 'Custom Dish',
        kotPrinted: false
      }
    ]);
    setCustomItemName('');
    setCustomItemPrice('');
    setShowCustomItemModal(false);
  };

  const handleSaveNote = () => {
    if (activeNoteItemIndex === null) return;
    setCartItems((prev) => {
      const updated = [...prev];
      updated[activeNoteItemIndex].notes = itemNoteText.trim() || undefined;
      return updated;
    });
    setActiveNoteItemIndex(null);
    setItemNoteText('');
  };

  // Order Placement and KOT dispatch (Non-blocking)
  const handleCreateOrUpdateOrder = (action: 'kot_only' | 'billing_direct') => {
    if (cartItems.length === 0) return;

    const assignedTableOrType = orderType === 'dine_in' ? 'Dine-In' : 'Takeaway';
    let nextKots: KOT[] = editingOrder ? [...(editingOrder.kots || [])] : [];

    // Find any incremental/new items that need KOT
    const incrementalKOTItems: { itemId: string; name: string; quantity: number; notes?: string; isVeg: boolean }[] = [];
    cartItems.forEach((item) => {
      const origQty = originalItemQtyMap.get(item.itemId) || 0;
      const extraQty = item.quantity - origQty;
      if (!editingOrder) {
        incrementalKOTItems.push({
          itemId: item.itemId,
          name: item.name,
          quantity: item.quantity,
          notes: item.notes,
          isVeg: item.isVeg
        });
      } else if (extraQty > 0) {
        incrementalKOTItems.push({
          itemId: item.itemId,
          name: item.name,
          quantity: extraQty,
          notes: item.notes,
          isVeg: item.isVeg
        });
      }
    });

    let generatedKotNum = 0;
    if (incrementalKOTItems.length > 0) {
      generatedKotNum = StorageService.getNextKOTNumber();
      const newKOT: KOT = {
        id: `kot-${Date.now()}`,
        kotNumber: generatedKotNum,
        orderId: editingOrder?.id || `ord-${Date.now()}`,
        tableNumber: assignedTableOrType,
        orderType,
        items: incrementalKOTItems,
        timestamp: new Date().toISOString(),
        status: 'pending'
      };
      nextKots.push(newKOT);
    }

    const finalizedItems: OrderItem[] = cartItems.map((i) => ({
      ...i,
      kotPrinted: true
    }));

    let orderToSave: Order;
    if (editingOrder) {
      orderToSave = {
        ...editingOrder,
        orderType,
        tableNumber: assignedTableOrType,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        items: finalizedItems,
        subtotal: currentSubtotal,
        discountType,
        discountValue,
        discountAmount,
        serviceChargeRate,
        serviceChargeAmount,
        parcelCharge,
        taxRate,
        taxAmount,
        totalAmount: grandTotal,
        previouslyPaidAmount: isSettledOrder && previouslyPaidAmount > 0 ? previouslyPaidAmount : undefined,
        kots: nextKots,
        status: isSettledOrder && additionalItemsSubtotal === 0 ? 'completed' : 'active'
      };
    } else {
      const { orderNumber, billNumber } = StorageService.getNextBillSequence();
      orderToSave = {
        id: `ord-${Date.now()}`,
        orderNumber,
        billNumber,
        orderType,
        tableNumber: assignedTableOrType,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        items: finalizedItems,
        subtotal: currentSubtotal,
        discountType,
        discountValue,
        discountAmount,
        serviceChargeRate,
        serviceChargeAmount,
        parcelCharge,
        taxRate,
        taxAmount,
        totalAmount: grandTotal,
        status: 'active',
        createdAt: new Date().toISOString(),
        kots: nextKots
      };
    }

    StorageService.clearActiveDraft();

    if (action === 'billing_direct') {
      // Direct Billing: auto-fires KOT to kitchen in background and opens Billing view
      onPlaceOrder(orderToSave, incrementalKOTItems.length > 0);
      onOpenBillingForOrder(orderToSave);
      setCartItems([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscountValue(0);
      if (editingOrder) onCancelEditingOrder();
    } else {
      // KOT Only: Dispatches KOT to kitchen immediately, leaves order ready to bill or start new
      onPlaceOrder(orderToSave, incrementalKOTItems.length > 0);
      setKotSentNotice({
        kotNum: generatedKotNum || (nextKots.length > 0 ? nextKots[nextKots.length - 1].kotNumber : 201),
        order: orderToSave,
        message: isSettledOrder && additionalItemsSubtotal > 0
          ? `Supplementary KOT #${generatedKotNum || 201} sent! Added items: +${formatCurrency(additionalItemsSubtotal, settings.currencySymbol)} (Due to settle)`
          : undefined
      });
      setCartItems([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscountValue(0);
      if (editingOrder) onCancelEditingOrder();
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-[calc(100vh-100px)] max-w-7xl mx-auto p-3 sm:p-5 gap-4 sm:gap-6 bg-[#FAF7F2]">
      {/* Left / Main Section: Menu & Category Browser */}
      <div className="flex-1 flex flex-col space-y-4">
        {/* Top Header & Search Bar */}
        <div className="bg-white p-4 rounded-3xl border border-amber-900/10 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-brand font-bold text-base sm:text-lg text-stone-900 flex items-center gap-2 tracking-wide uppercase">
                Order Terminal
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
                  {filteredMenu.length} Dishes
                </span>
              </h2>
              <p className="text-xs text-stone-500 font-medium">Tap dishes to add to order • Open seating</p>
            </div>

            <div className="flex items-center gap-2">
              {onNavigateToMenuManager && (
                <button
                  type="button"
                  onClick={onNavigateToMenuManager}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 rounded-2xl text-xs font-bold transition shadow-xs"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-700" />
                  <span>Menu & Prices</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowCustomItemModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100/80 text-amber-950 border border-amber-200 rounded-2xl text-xs font-bold transition shadow-xs"
              >
                <Plus className="w-3.5 h-3.5 text-amber-700" />
                <span>Custom Dish</span>
              </button>
            </div>
          </div>

          {/* KOT Sent Success Banner with Immediate Settlement Action */}
          {kotSentNotice && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in shadow-xs">
              <div className="flex items-center gap-2.5 text-xs">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <strong>✓ KOT #{kotSentNotice.kotNum} sent to Kitchen KDS!</strong>
                  <span className="block text-[11px] text-emerald-800">
                    Bill #{kotSentNotice.order.billNumber} • {formatCurrency(kotSentNotice.order.totalAmount, settings.currencySymbol)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onOpenBillingForOrder(kotSentNotice.order);
                    setKotSentNotice(null);
                  }}
                  className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs rounded-xl shadow-xs transition active:scale-95"
                >
                  Settle Bill Now
                </button>
                <button
                  type="button"
                  onClick={() => setKotSentNotice(null)}
                  className="px-3 py-2 bg-white hover:bg-stone-100 text-stone-700 font-semibold text-xs rounded-xl border border-stone-200"
                >
                  Start Next
                </button>
              </div>
            </div>
          )}

          {/* Active Edit Alert Bar */}
          {editingOrder && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-between text-xs text-amber-950 font-medium">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-700" />
                <span>
                  Adding items to running order: <strong>{editingOrder.tableNumber}</strong> (Bill #{editingOrder.billNumber})
                </span>
              </div>
              <button
                type="button"
                onClick={onCancelEditingOrder}
                className="px-3 py-1 bg-white hover:bg-stone-100 text-stone-700 font-bold rounded-xl border border-stone-200"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Search and Veg / Non-Veg Filters */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by dish name or short code (e.g. FFR, BKT, CCP)..."
                className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 placeholder-stone-400 text-xs focus:outline-none focus:border-amber-600 focus:bg-white transition"
              />
            </div>

            {/* Veg / Non-Veg Switch */}
            <div className="flex items-center bg-stone-100 border border-stone-200 rounded-2xl p-1 shrink-0 gap-1">
              <button
                type="button"
                onClick={() => setVegFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  vegFilter === 'all' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setVegFilter('veg')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  vegFilter === 'veg' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Veg
              </button>
              <button
                type="button"
                onClick={() => setVegFilter('non-veg')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  vegFilter === 'non-veg' ? 'bg-red-100 text-red-900 border border-red-300 shadow-xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-red-600" />
                Non-Veg
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar pt-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all shadow-xs ${
                  selectedCategory === cat
                    ? 'bg-amber-700 text-white shadow-amber-900/10'
                    : 'bg-stone-50 text-stone-600 border border-stone-200 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 flex-1 overflow-y-auto">
          {filteredMenu.map((item) => {
            const inCart = cartItems.find((i) => i.itemId === item.id);

            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => handleAddToCart(e, item)}
                className={`relative flex flex-col justify-between p-3.5 rounded-3xl border text-left transition-all group ${
                  inCart
                    ? 'bg-amber-50/80 border-amber-400 shadow-sm'
                    : 'bg-white border-amber-900/10 hover:border-amber-400 hover:shadow-md'
                }`}
              >
                {/* Veg/Non-Veg & Code Indicator */}
                <div className="flex items-center justify-between w-full mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                        item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                      }`}
                    />
                    {item.shortCode && (
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-600 uppercase border border-stone-200">
                        {item.shortCode}
                      </span>
                    )}
                  </div>
                  {inCart && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-700 text-white text-[11px] font-black">
                      {inCart.quantity} in cart
                    </span>
                  )}
                </div>

                {/* Name & Description */}
                <div>
                  <h4 className="font-bold text-stone-900 text-xs sm:text-sm line-clamp-2 leading-tight group-hover:text-amber-800 transition">
                    {item.name}
                  </h4>
                  {item.description && (
                    <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5">
                      {item.description}
                    </p>
                  )}
                </div>

                {/* Price & Add Tag */}
                <div className="flex items-center justify-between w-full mt-3 pt-2 border-t border-stone-100">
                  <span className="text-sm font-extrabold text-amber-900 font-mono">
                    {formatCurrency(item.price, settings.currencySymbol)}
                  </span>
                  <span className="p-1.5 rounded-xl bg-stone-100 text-stone-700 group-hover:bg-amber-700 group-hover:text-white transition shadow-xs">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Section: Order Cart Sidebar */}
      <div className="w-full lg:w-96 bg-white border border-amber-900/10 rounded-3xl flex flex-col justify-between shrink-0 shadow-sm overflow-hidden">
        {/* Cart Header with TOP-LEVEL DINE IN / TAKE AWAY TOGGLE */}
        <div className="p-4 border-b border-amber-900/10 space-y-3.5 bg-stone-50/70">
          {/* Editing Mode Banner */}
          {editingOrder && (
            <div className={`p-3 rounded-2xl border text-xs space-y-1 ${
              isSettledOrder && previouslyPaidAmount > 0
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-blue-50 border-blue-200 text-blue-950'
            }`}>
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5 uppercase tracking-wide">
                  <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                  {isSettledOrder && previouslyPaidAmount > 0 ? 'Modifying Settled Bill' : 'Modifying Active Bill'} #{editingOrder.billNumber}
                </span>
                <button
                  type="button"
                  onClick={onCancelEditingOrder}
                  className="text-[11px] text-stone-500 hover:text-stone-800 underline"
                >
                  Cancel Edit
                </button>
              </div>
              {isSettledOrder && previouslyPaidAmount > 0 ? (
                <div className="text-[11px] text-stone-600 flex justify-between pt-0.5">
                  <span>Already Paid: <strong>{formatCurrency(previouslyPaidAmount, settings.currencySymbol)}</strong></span>
                  <span className="text-amber-900 font-bold">Due: +{formatCurrency(netPayableNow, settings.currencySymbol)}</span>
                </div>
              ) : (
                <div className="text-[11px] text-stone-600">
                  Unsettled order. New items will update full bill with normal taxes/service charges.
                </div>
              )}
            </div>
          )}

          {/* Strictly 2 Options: a. Dine in  b. Take away (Placed at the very top of order window) */}
          <div className="grid grid-cols-2 gap-1.5 bg-stone-100 p-1.5 rounded-2xl border border-stone-200">
            <button
              type="button"
              onClick={() => setOrderType('dine_in')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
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
              onClick={() => setOrderType('takeaway')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                orderType === 'takeaway'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Take Away</span>
            </button>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="font-brand font-bold text-sm text-stone-900 flex items-center gap-2 uppercase tracking-wide">
              <ShoppingBag className="w-4 h-4 text-amber-700" />
              Active Cart
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
                {totalItemQuantity} items
              </span>
            </h3>
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={() => setCartItems([])}
                className="text-xs text-red-600 hover:text-red-700 font-semibold"
              >
                Clear Cart
              </button>
            )}
          </div>
        </div>

        {/* Cart Items List */}
        <div className="p-4 flex-1 overflow-y-auto space-y-2.5 min-h-[160px] max-h-[320px] lg:max-h-none">
          {cartItems.length === 0 ? (
            <div className="text-center py-12 text-stone-400">
              <ShoppingBag className="w-10 h-10 mx-auto mb-2 text-stone-300" />
              <p className="text-xs font-bold text-stone-600">No items in cart</p>
              <p className="text-[11px] text-stone-400">Tap dishes to add to this order</p>
            </div>
          ) : (
            cartItems.map((item, idx) => (
              <div
                key={`${item.itemId}-${idx}`}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF7F2] border border-amber-900/10 shadow-xs"
              >
                <div className="flex-1 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                    <span className="font-bold text-xs text-stone-900 line-clamp-1">{item.name}</span>
                  </div>
                  <div className="text-[11px] text-stone-500 font-mono mt-0.5">
                    {formatCurrency(item.price, settings.currencySymbol)} × {item.quantity} = <strong className="text-stone-800">{formatCurrency(item.price * item.quantity, settings.currencySymbol)}</strong>
                  </div>
                  {item.notes && (
                    <div className="text-[10px] text-amber-800 font-semibold italic mt-0.5">
                      Note: {item.notes}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Edit Item Note */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNoteItemIndex(idx);
                      setItemNoteText(item.notes || '');
                    }}
                    title="Add special instructions"
                    className="p-1.5 text-stone-400 hover:text-amber-800 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  {/* Quantity Controls */}
                  <div className="flex items-center bg-white border border-stone-200 rounded-xl p-0.5 shadow-xs">
                    <button
                      type="button"
                      onClick={(e) => handleUpdateQuantity(e, idx, -1)}
                      className="p-1 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-black text-stone-900 font-mono">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleUpdateQuantity(e, idx, 1)}
                      className="p-1 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={(e) => handleRemoveItem(e, idx)}
                    className="p-1.5 text-stone-400 hover:text-red-600 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Bottom Calculations & Action Buttons */}
        <div className="p-4 bg-stone-50/90 border-t border-amber-900/10 space-y-3.5">
          {/* Summary Lines */}
          <div className="space-y-1.5 text-xs text-stone-600 font-medium">
            {isSettledOrder && previouslyPaidAmount > 0 ? (
              <>
                <div className="flex justify-between text-stone-700">
                  <span>Current Cart Subtotal ({totalItemQuantity} items)</span>
                  <span className="font-mono font-bold text-stone-800">{formatCurrency(currentSubtotal, settings.currencySymbol)}</span>
                </div>
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Previously Settled & Paid</span>
                  <span className="font-mono font-bold">-{formatCurrency(previouslyPaidAmount, settings.currencySymbol)}</span>
                </div>
                <div className="flex justify-between text-stone-500 text-[11px]">
                  <span>GST / Service Charge</span>
                  <span>₹0 (Already Paid)</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-stone-200 text-stone-900 font-bold">
                  <span className="font-brand uppercase tracking-wider text-sm text-amber-900">Payable Now (Difference):</span>
                  <span className="text-xl font-black text-amber-900 font-mono">
                    {formatCurrency(netPayableNow, settings.currencySymbol)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span>Item Subtotal ({totalItemQuantity} items)</span>
                  <span className="font-mono font-bold text-stone-800">{formatCurrency(currentSubtotal, settings.currencySymbol)}</span>
                </div>

                {/* Per-Item Parcel Packaging Charge */}
                {orderType === 'takeaway' && totalItemQuantity > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-amber-950 block">Parcel Fee ({formatCurrency(perItemParcelRate, settings.currencySymbol)}/dish)</span>
                      <span className="text-[11px] text-stone-500">
                        {totalItemQuantity} × {formatCurrency(perItemParcelRate, settings.currencySymbol)} = {formatCurrency(perItemParcelRate * totalItemQuantity, settings.currencySymbol)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsParcelChargeEnabled(!isParcelChargeEnabled)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                        isParcelChargeEnabled ? 'bg-amber-700 text-white' : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {isParcelChargeEnabled ? 'Applied' : 'Waived'}
                    </button>
                  </div>
                )}

                {settings.enableServiceCharge && serviceChargeAmount > 0 && (
                  <div className="flex justify-between text-stone-700">
                    <span>Service Charge ({serviceChargeRate}%)</span>
                    <span className="font-mono font-bold">+{formatCurrency(serviceChargeAmount, settings.currencySymbol)}</span>
                  </div>
                )}

                {settings.enableTax && taxAmount > 0 && (
                  <div className="flex justify-between text-stone-700">
                    <span>GST ({taxRate}%)</span>
                    <span className="font-mono font-bold">+{formatCurrency(taxAmount, settings.currencySymbol)}</span>
                  </div>
                )}

                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Discount</span>
                    <span className="font-mono font-bold">-{formatCurrency(discountAmount, settings.currencySymbol)}</span>
                  </div>
                )}

                <div className="flex justify-between items-baseline pt-2 border-t border-stone-200 text-stone-900 font-bold">
                  <span className="font-brand uppercase tracking-wider text-sm">Total Amount:</span>
                  <span className="text-xl font-black text-amber-900 font-mono">
                    {formatCurrency(grandTotal, settings.currencySymbol)}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Action Trigger Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={cartItems.length === 0}
              onClick={() => handleCreateOrUpdateOrder('kot_only')}
              className="flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed text-stone-800 text-xs font-bold border border-stone-300 transition active:scale-95 shadow-xs"
            >
              <Send className="w-4 h-4 text-amber-700" />
              {editingOrder ? 'SEND EXTRA KOT' : 'FIRE KOT'}
            </button>

            <button
              type="button"
              disabled={cartItems.length === 0}
              onClick={() => handleCreateOrUpdateOrder('billing_direct')}
              className="flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-amber-700 hover:bg-amber-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold transition active:scale-95 shadow-md shadow-amber-900/10"
            >
              <Receipt className="w-4 h-4" />
              {editingOrder ? 'UPDATE & SETTLE' : 'SETTLE BILL'}
            </button>
          </div>
        </div>
      </div>

      {/* Custom Item Modal */}
      {showCustomItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4">
          <div className="w-full max-w-sm bg-white border border-amber-900/15 rounded-3xl shadow-2xl p-6 text-stone-900 space-y-4">
            <h3 className="font-brand font-bold text-base text-stone-900 uppercase">Add Custom Dish</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-stone-600 font-semibold">Item Name</label>
                <input
                  type="text"
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  placeholder="e.g. Special Masala Toast"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-xs text-stone-900 mt-1 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs text-stone-600 font-semibold">Price ({settings.currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  value={customItemPrice}
                  onChange={(e) => setCustomItemPrice(e.target.value)}
                  placeholder="e.g. 50"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-xs text-stone-900 mt-1 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowCustomItemModal(false)}
                className="px-4 py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddCustomItem}
                disabled={!customItemName.trim() || !customItemPrice}
                className="px-4 py-2.5 rounded-2xl bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white text-xs font-bold shadow-xs"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Item Note Modal */}
      {activeNoteItemIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4">
          <div className="w-full max-w-sm bg-white border border-amber-900/15 rounded-3xl shadow-2xl p-6 text-stone-900 space-y-4">
            <h3 className="font-brand font-bold text-base text-stone-900 uppercase">Special Instructions</h3>
            <p className="text-xs text-stone-500 font-medium">
              For dish: <strong>{cartItems[activeNoteItemIndex]?.name}</strong>
            </p>
            <input
              type="text"
              value={itemNoteText}
              onChange={(e) => setItemNoteText(e.target.value)}
              placeholder="e.g. Less sugar / Extra spicy / Well done"
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-xs text-stone-900 focus:outline-none focus:border-amber-600 focus:bg-white"
            />
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveNoteItemIndex(null)}
                className="px-4 py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNote}
                className="px-4 py-2.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
