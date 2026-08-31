import React, { useState } from 'react';
import { 
  Plus, Edit2, Trash2, Check, X, Search, RotateCcw, Sparkles 
} from 'lucide-react';
import { MenuItem, OutletSettings } from '../types';
import { formatCurrency } from '../lib/formatters';
import { DEFAULT_MENU, StorageService } from '../lib/storage';

interface MenuManagerViewProps {
  menu: MenuItem[];
  settings: OutletSettings;
  onSaveMenu: (newMenu: MenuItem[]) => void;
}

export const MenuManagerView: React.FC<MenuManagerViewProps> = ({
  menu,
  settings,
  onSaveMenu
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isNewItemModal, setIsNewItemModal] = useState(false);

  // Form State
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Hot Chai & Beverages');
  const [formPrice, setFormPrice] = useState('');
  const [formIsVeg, setFormIsVeg] = useState(true);
  const [formDescription, setFormDescription] = useState('');
  const [formShortCode, setFormShortCode] = useState('');

  const categories = Array.from(new Set(menu.map((i) => i.category)));

  const filteredItems = menu.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.shortCode && item.shortCode.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory(categories[0] || 'Hot Chai & Beverages');
    setFormPrice('');
    setFormIsVeg(true);
    setFormDescription('');
    setFormShortCode('');
    setIsNewItemModal(true);
  };

  const handleOpenEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormPrice(item.price.toString());
    setFormIsVeg(item.isVeg);
    setFormDescription(item.description || '');
    setFormShortCode(item.shortCode || '');
    setIsNewItemModal(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = parseFloat(formPrice);
    if (!formName.trim() || isNaN(priceNum) || priceNum < 0) return;

    if (editingItem) {
      // Update
      const updated = menu.map((i) =>
        i.id === editingItem.id
          ? {
              ...i,
              name: formName.trim(),
              category: formCategory.trim(),
              price: priceNum,
              isVeg: formIsVeg,
              description: formDescription.trim() || undefined,
              shortCode: formShortCode.trim().toUpperCase() || undefined
            }
          : i
      );
      onSaveMenu(updated);
    } else {
      // Create new
      const newItem: MenuItem = {
        id: `item-${Date.now()}`,
        name: formName.trim(),
        category: formCategory.trim(),
        price: priceNum,
        isVeg: formIsVeg,
        isAvailable: true,
        description: formDescription.trim() || undefined,
        shortCode: formShortCode.trim().toUpperCase() || undefined
      };
      onSaveMenu([...menu, newItem]);
    }

    setIsNewItemModal(false);
  };

  const handleToggleAvailability = (id: string) => {
    const updated = menu.map((i) => (i.id === id ? { ...i, isAvailable: !i.isAvailable } : i));
    onSaveMenu(updated);
  };

  const handleDeleteItem = (id: string) => {
    if (window.confirm('Are you sure you want to remove this item from the menu?')) {
      const updated = menu.filter((i) => i.id !== id);
      onSaveMenu(updated);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 bg-[#FAF7F2] min-h-[calc(100vh-100px)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-amber-900/10 bg-white p-5 rounded-3xl shadow-xs">
        <div>
          <h2 className="font-brand font-bold text-xl text-stone-900 flex items-center gap-2.5 uppercase tracking-wide">
            Menu & Price Management
            <span className="px-3 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
              {menu.length} Items
            </span>
          </h2>
          <p className="text-xs text-stone-500 font-medium mt-0.5">Add dishes, update prices & toggle stock availability in real-time</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset menu to the official The Addabaj Cafe blackboard menu (34 authentic items & prices)?')) {
                const officialMenu = StorageService.resetMenuToOfficialBlackboard();
                onSaveMenu(officialMenu);
              }
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs border border-stone-200 shadow-xs transition active:scale-95 shrink-0"
            title="Reset menu to the authentic blackboard pricing"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
            <span>Reset to Chalkboard Menu</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs shadow-xs transition active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Dish / Beverage</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search menu items by name or code..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-2xl text-stone-900 placeholder-stone-400 text-xs focus:outline-none focus:border-amber-600 shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition shrink-0 shadow-xs ${
              selectedCategory === 'All'
                ? 'bg-amber-700 text-white'
                : 'bg-white text-stone-600 border border-stone-200 hover:text-stone-900'
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCategory(c)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition shrink-0 shadow-xs ${
                selectedCategory === c
                  ? 'bg-amber-700 text-white'
                  : 'bg-white text-stone-600 border border-stone-200 hover:text-stone-900'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
              item.isAvailable
                ? 'bg-white border-amber-900/10 shadow-xs'
                : 'bg-stone-50 border-stone-200 opacity-60'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                  <span className="font-bold text-stone-900 text-sm">{item.name}</span>
                </div>
                <span className="font-black text-sm text-amber-900 font-mono shrink-0">
                  {formatCurrency(item.price, settings.currencySymbol)}
                </span>
              </div>

              {item.description && (
                <p className="text-xs text-stone-500 line-clamp-2 mb-2 font-medium">{item.description}</p>
              )}

              <div className="flex items-center gap-2 text-[11px] text-stone-500 mb-3">
                <span className="px-2.5 py-0.5 rounded-lg bg-stone-100 text-stone-700 font-semibold border border-stone-200">
                  {item.category}
                </span>
                {item.shortCode && (
                  <span className="px-2 py-0.5 rounded-lg bg-stone-50 border border-stone-200 font-mono font-bold text-stone-600">
                    {item.shortCode}
                  </span>
                )}
              </div>
            </div>

            {/* Actions Bar */}
            <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
              {/* Availability Toggle */}
              <button
                type="button"
                onClick={() => handleToggleAvailability(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  item.isAvailable
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                    : 'bg-red-50 text-red-800 border border-red-300'
                }`}
              >
                {item.isAvailable ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                {item.isAvailable ? 'In Stock' : 'Sold Out'}
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(item)}
                  className="p-2 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition"
                  title="Edit details & price"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(item.id)}
                  className="p-2 rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                  title="Delete from menu"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit / Add Modal */}
      {isNewItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4">
          <form
            onSubmit={handleSaveItem}
            className="w-full max-w-md bg-white border border-amber-900/15 rounded-3xl shadow-2xl p-6 text-stone-900 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-amber-900/10">
              <h3 className="font-brand font-bold text-base uppercase text-stone-900">
                {editingItem ? 'Edit Menu Item' : 'Add New Item'}
              </h3>
              <button
                type="button"
                onClick={() => setIsNewItemModal(false)}
                className="p-1 text-stone-400 hover:text-stone-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-stone-600 font-semibold">Dish / Item Name</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Masala Kulhad Chai"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 mt-1 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 font-semibold">Price ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="25"
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 mt-1 focus:outline-none focus:border-amber-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-stone-600 font-semibold">Short Code (POS Code)</label>
                  <input
                    type="text"
                    value={formShortCode}
                    onChange={(e) => setFormShortCode(e.target.value)}
                    placeholder="MKC"
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 mt-1 uppercase font-mono focus:outline-none focus:border-amber-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-stone-600 font-semibold">Category</label>
                <input
                  type="text"
                  required
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  placeholder="Hot Chai & Beverages"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 mt-1 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="text-stone-600 font-semibold">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Cardamom and ginger infused tea brewed in clay pot..."
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-2xl text-stone-900 mt-1 focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <label className="text-stone-600 font-semibold">Diet Type:</label>
                <button
                  type="button"
                  onClick={() => setFormIsVeg(true)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    formIsVeg ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  Veg
                </button>
                <button
                  type="button"
                  onClick={() => setFormIsVeg(false)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    !formIsVeg ? 'bg-red-100 text-red-900 border border-red-300' : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  Non-Veg
                </button>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setIsNewItemModal(false)}
                className="px-4 py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs"
              >
                Save to Menu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
