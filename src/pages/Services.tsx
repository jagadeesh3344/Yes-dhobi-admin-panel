import React, { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Search,
  Plus,
  WashingMachine,
  Shirt,
  Wind,
  Sparkles,
  Droplets,
  Home,
  Trash2,
  Edit3,
  Layers,
  Scale,
  Tag,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  SlidersHorizontal,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useData } from '@/context/DataContext';
import { ServiceModal } from '@/components/modals/ServiceModal';
import { SurchargeModal } from '@/components/modals/SurchargeModal';
import { CatalogItemModal } from '@/components/modals/CatalogItemModal';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { CatalogItem, ServiceCategory, SubCategory, SurchargeRule } from '@/types';
import { useToast } from '@/context/ToastContext';

export default function Services() {
  const {
    services,
    subCategories,
    catalogItems,
    surcharges,
    reload,
    updateService,
    deleteService,
    toggleServiceStatus,
    addSubCategory,
    updateSubCategory,
    deleteSubCategory,
    addCatalogItem,
    updateCatalogItem,
    toggleCatalogItemStatus,
    deleteCatalogItem,
    toggleSurchargeStatus,
    deleteSurcharge,
  } = useData();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'catalog' | 'surcharges'>('catalog');
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryVisibility, setCategoryVisibility] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<ServiceCategory | null>(null);
  const [serviceToDelete, setServiceToDelete] = useState<ServiceCategory | null>(null);

  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedSubFilter, setSelectedSubFilter] = useState<string>('ALL');
  const [itemVisibility, setItemVisibility] = useState<'ALL' | 'VISIBLE' | 'HIDDEN'>('ALL');
  const [itemSearch, setItemSearch] = useState('');
  const [searchAllCategories, setSearchAllCategories] = useState(false);

  // Quick inline rate edit for selected category
  const [quickRate, setQuickRate] = useState<string>('');
  const [savingRate, setSavingRate] = useState(false);

  // Inline item numeric drafts (itemId -> string value for price or approxWeightGrams)
  const [itemDraftValues, setItemDraftValues] = useState<Record<string, string>>({});
  const [savingItemId, setSavingItemId] = useState<string | null>(null);

  // Bulk selection state
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMoveSubId, setBulkMoveSubId] = useState<string>('');

  // Sub-category creation / rename
  const [newSubName, setNewSubName] = useState('');
  const [editingSub, setEditingSub] = useState<SubCategory | null>(null);
  const [editingSubName, setEditingSubName] = useState('');

  // Modals
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<CatalogItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<CatalogItem | null>(null);
  const [isSurchargeModalOpen, setIsSurchargeModalOpen] = useState(false);
  const [surchargeToEdit, setSurchargeToEdit] = useState<SurchargeRule | null>(null);
  const [surchargeToDelete, setSurchargeToDelete] = useState<SurchargeRule | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!selectedServiceId && services.length > 0) {
      setSelectedServiceId(services[0].id);
    }
  }, [services, selectedServiceId]);

  const activeService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? services[0] ?? null,
    [services, selectedServiceId],
  );

  useEffect(() => {
    if (activeService) {
      setQuickRate(String(activeService.ratePerKgOrItem ?? 0));
    }
    setSelectedItemIds(new Set());
    setItemDraftValues({});
  }, [activeService]);

  const getServiceIcon = (iconName?: string) => {
    switch (iconName) {
      case 'Shirt':
        return Shirt;
      case 'Wind':
        return Wind;
      case 'Sparkles':
        return Sparkles;
      case 'Droplets':
        return Droplets;
      case 'Home':
      case 'BedDouble':
        return Home;
      default:
        return WashingMachine;
    }
  };

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      if (categoryVisibility === 'ACTIVE' && s.status !== 'Active') return false;
      if (categoryVisibility === 'INACTIVE' && s.status === 'Active') return false;
      if (!categorySearch.trim()) return true;
      const q = categorySearch.trim().toLowerCase();
      return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
    });
  }, [services, categorySearch, categoryVisibility]);

  const activeServiceSubCategories = useMemo(
    () =>
      activeService
        ? subCategories.filter((sc) => sc.serviceCategoryId === Number(activeService.id))
        : [],
    [subCategories, activeService],
  );

  const displayedItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return catalogItems.filter((it) => {
      if (!searchAllCategories && activeService && it.serviceCategoryId !== Number(activeService.id)) {
        return false;
      }
      if (!searchAllCategories) {
        if (selectedSubFilter === 'GENERAL' && it.subCategory) return false;
        if (
          selectedSubFilter !== 'ALL' &&
          selectedSubFilter !== 'GENERAL' &&
          it.subCategory !== selectedSubFilter
        ) {
          return false;
        }
      }
      if (itemVisibility === 'VISIBLE' && !it.isActive) return false;
      if (itemVisibility === 'HIDDEN' && it.isActive) return false;
      if (q) {
        return (
          it.name.toLowerCase().includes(q) ||
          (it.subCategory ?? '').toLowerCase().includes(q) ||
          it.code.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalogItems, activeService, selectedSubFilter, itemVisibility, itemSearch, searchAllCategories]);

  const isKgService = activeService?.rateUnit === '/kg';

  const handleSaveQuickRate = async () => {
    if (!activeService || savingRate) return;
    const numeric = Number(quickRate);
    if (Number.isNaN(numeric) || numeric < 0) {
      showToast('Invalid Rate', 'Enter a valid non-negative price.', 'error');
      return;
    }
    setSavingRate(true);
    try {
      await updateService(activeService.id, { ratePerKgOrItem: numeric });
    } finally {
      setSavingRate(false);
    }
  };

  const handleAddSubCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeService || !newSubName.trim()) return;
    try {
      await addSubCategory({ serviceCategoryId: Number(activeService.id), name: newSubName.trim() });
      setNewSubName('');
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Could not add sub-category', 'error');
    }
  };

  const handleSaveSubRename = async (sc: SubCategory) => {
    if (!editingSubName.trim()) return;
    try {
      await updateSubCategory(sc.id, { name: editingSubName.trim() });
      if (selectedSubFilter === sc.name) setSelectedSubFilter(editingSubName.trim());
      setEditingSub(null);
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Could not rename sub-category', 'error');
    }
  };

  const handleInlineItemSave = async (item: CatalogItem, itemIsKg: boolean) => {
    const raw = itemDraftValues[item.id];
    if (raw === undefined) return;
    const num = Number(raw);
    if (Number.isNaN(num) || num < 0) {
      showToast('Invalid Value', 'Enter a valid number.', 'error');
      return;
    }
    setSavingItemId(item.id);
    try {
      if (itemIsKg) {
        if (num < 10 || num > 25000) {
          showToast('Invalid Weight', 'Approx weight must be between 10g and 25000g.', 'error');
          return;
        }
        await updateCatalogItem(item.id, { approxWeightGrams: Math.round(num), price: 0 });
      } else {
        await updateCatalogItem(item.id, { price: Math.round(num) });
      }
      setItemDraftValues((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
    } finally {
      setSavingItemId(null);
    }
  };

  const handleQuickSubChange = async (item: CatalogItem, subCategoryIdStr: string) => {
    const selectedSub = subCategories.find((s) => String(s.id) === subCategoryIdStr) || null;
    await updateCatalogItem(item.id, {
      subCategoryId: selectedSub ? selectedSub.id : null,
      subCategory: selectedSub ? selectedSub.name : null,
    });
  };

  const toggleSelectItem = (id: string) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllDisplayed = () => {
    if (displayedItems.length === 0) return;
    const allSelected = displayedItems.every((it) => selectedItemIds.has(it.id));
    if (allSelected) {
      setSelectedItemIds(new Set());
    } else {
      setSelectedItemIds(new Set(displayedItems.map((it) => it.id)));
    }
  };

  const handleBulkVisibility = async (isActive: boolean) => {
    if (selectedItemIds.size === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      for (const id of selectedItemIds) {
        await updateCatalogItem(id, { isActive });
      }
      setSelectedItemIds(new Set());
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkMoveSubCategory = async () => {
    if (selectedItemIds.size === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      const sub = subCategories.find((s) => String(s.id) === bulkMoveSubId) || null;
      for (const id of selectedItemIds) {
        await updateCatalogItem(id, {
          subCategoryId: sub ? sub.id : null,
          subCategory: sub ? sub.name : null,
        });
      }
      setSelectedItemIds(new Set());
      setBulkMoveSubId('');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItemIds.size === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      for (const id of selectedItemIds) {
        await deleteCatalogItem(id);
      }
      setSelectedItemIds(new Set());
    } finally {
      setBulkBusy(false);
    }
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await reload();
      showToast('Catalog Synced', 'Loaded latest live categories and items from backend.', 'info');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header & Top Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            Product Catalog &amp; Pricing Control
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Full Zepto-style control over Categories, Per-KG Rates, Sub-categories &amp; Items — changes sync immediately to Customer App &amp; Website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Categories &amp; Items ({catalogItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('surcharges')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'surcharges'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Surcharge Rules ({surcharges.length})
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />
            Sync Live
          </Button>

          {activeTab === 'catalog' && (
            <Button
              size="sm"
              onClick={() => {
                setServiceToEdit(null);
                setIsModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add Category
            </Button>
          )}
        </div>
      </div>

      {activeTab === 'catalog' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PANEL: Categories Directory */}
          <Card className="lg:col-span-4 rounded-2xl border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Categories ({filteredServices.length})
                </span>
                <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px] font-bold">
                  {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCategoryVisibility(f)}
                      className={`px-2 py-0.5 rounded-md cursor-pointer ${
                        categoryVisibility === f
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {f === 'ALL' ? 'All' : f === 'ACTIVE' ? 'Live' : 'Hidden'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  placeholder="Filter categories..."
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  className="pl-8 h-8 text-xs bg-white"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
              {filteredServices.map((service) => {
                const Icon = getServiceIcon(service.iconName);
                const isSelected = activeService?.id === service.id && !searchAllCategories;
                const catItemCount = catalogItems.filter(
                  (i) => i.serviceCategoryId === Number(service.id),
                ).length;
                const isKg = service.rateUnit === '/kg';

                return (
                  <div
                    key={service.id}
                    onClick={() => {
                      setSearchAllCategories(false);
                      setSelectedServiceId(service.id);
                      setSelectedSubFilter('ALL');
                    }}
                    className={`p-3.5 cursor-pointer transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'bg-blue-50/80 border-l-4 border-l-blue-600'
                        : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                        isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900 truncate">
                          {service.name}
                        </h4>
                        <span
                          className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                            isKg
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          ₹{service.ratePerKgOrItem}
                          {service.rateUnit}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <span className="text-[11px] text-slate-500 font-medium">
                          {catItemCount || service.itemCount || 0} items • {isKg ? 'By Weight' : 'Per Piece'}
                        </span>

                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => toggleServiceStatus(service.id)}
                            title={service.status === 'Active' ? 'Hide category' : 'Show category'}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                              service.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {service.status === 'Active' ? 'Live' : 'Hidden'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setServiceToEdit(service);
                              setIsModalOpen(true);
                            }}
                            title="Category Settings"
                            className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setServiceToDelete(service)}
                            title="Delete Category"
                            className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-white cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* RIGHT PANEL: Active Category Quick Controls, Sub-categories & Editable Items */}
          <Card className="lg:col-span-8 rounded-2xl border-slate-200 shadow-2xs overflow-hidden">
            {activeService ? (
              <>
                {/* Selected Category Quick-Rate & Settings Header */}
                <div className="p-5 border-b border-slate-100 bg-slate-50/60 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Layers className="w-4 h-4 text-blue-600" />
                        <h3 className="text-lg font-black text-slate-900">
                          {searchAllCategories ? 'All Catalog Items Search' : activeService.name}
                        </h3>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            isKgService
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {isKgService ? 'Per-KG Pricing' : `Per-Piece (${activeService.rateUnit})`}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {isKgService
                          ? 'Weight-priced category: customers select estimated KG and rider confirms actual KG at pickup.'
                          : activeService.description || 'Edit individual garment item prices, sub-categories, or visibility inline below.'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setServiceToEdit(activeService);
                          setIsModalOpen(true);
                        }}
                        className="text-xs font-semibold"
                      >
                        <Edit3 className="w-3.5 h-3.5 mr-1" />
                        Category Settings
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setItemToEdit(null);
                          setIsItemModalOpen(true);
                        }}
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        Add Item
                      </Button>
                    </div>
                  </div>

                  {/* Quick Inline Rate Editor Bar */}
                  {!searchAllCategories && (
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-bold text-slate-700">
                          {isKgService ? '1 KG Rate (₹):' : 'Category Base Price (₹):'}
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={quickRate}
                          onChange={(e) => setQuickRate(e.target.value)}
                          className="w-24 h-8 px-2.5 text-sm font-black text-slate-900 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:border-blue-600 outline-none"
                        />
                        <span className="text-xs font-semibold text-slate-400">
                          {activeService.rateUnit}
                        </span>
                        <Button
                          size="sm"
                          disabled={
                            savingRate || quickRate === String(activeService.ratePerKgOrItem ?? 0)
                          }
                          onClick={handleSaveQuickRate}
                          className="h-8 text-xs font-bold"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" />
                          {savingRate ? 'Saving...' : 'Save Rate'}
                        </Button>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>SLA: {activeService.leadTimeHours} hrs</span>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => toggleServiceStatus(activeService.id)}
                          className="font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          {activeService.status === 'Active' ? 'Hide from Customers' : 'Make Live'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Sub-categories Bar */}
                {!searchAllCategories && (
                  <div className="px-5 py-3 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedSubFilter('ALL')}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          selectedSubFilter === 'ALL'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        All (
                        {
                          catalogItems.filter(
                            (i) => i.serviceCategoryId === Number(activeService.id),
                          ).length
                        }
                        )
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedSubFilter('GENERAL')}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          selectedSubFilter === 'GENERAL'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        General
                      </button>
                      {activeServiceSubCategories.map((sc) =>
                        editingSub?.id === sc.id ? (
                          <div
                            key={sc.id}
                            className="inline-flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200"
                          >
                            <input
                              type="text"
                              value={editingSubName}
                              onChange={(e) => setEditingSubName(e.target.value)}
                              className="text-xs bg-white border border-blue-300 rounded px-2 py-0.5 w-28"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveSubRename(sc)}
                              className="text-[11px] font-bold text-blue-700 px-1.5 cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSub(null)}
                              className="text-[11px] text-slate-500 px-1 cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div
                            key={sc.id}
                            className="inline-flex items-center rounded-full bg-slate-100 overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedSubFilter(sc.name)}
                              className={`px-3 py-1 text-xs font-bold cursor-pointer ${
                                selectedSubFilter === sc.name
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {sc.name}
                            </button>
                            <button
                              type="button"
                              title="Rename Sub-category"
                              onClick={() => {
                                setEditingSub(sc);
                                setEditingSubName(sc.name);
                              }}
                              className="px-1.5 py-1 text-slate-500 hover:text-blue-600 text-[11px] cursor-pointer"
                            >
                              ✎
                            </button>
                            <button
                              type="button"
                              title="Delete Sub-category"
                              onClick={() => deleteSubCategory(sc.id)}
                              className="pr-2 py-1 text-slate-400 hover:text-red-600 text-[11px] cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        ),
                      )}
                    </div>

                    <form onSubmit={handleAddSubCategory} className="flex items-center gap-1.5">
                      <Input
                        placeholder="New sub-category..."
                        value={newSubName}
                        onChange={(e) => setNewSubName(e.target.value)}
                        className="h-8 w-36 text-xs bg-white"
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs font-semibold"
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Sub-category
                      </Button>
                    </form>
                  </div>
                )}

                {/* Search + Filter + Bulk Actions Toolbar */}
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/40 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative w-60">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <Input
                        placeholder="Search garment name or code..."
                        value={itemSearch}
                        onChange={(e) => setItemSearch(e.target.value)}
                        className="pl-8 h-8 text-xs bg-white"
                      />
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={searchAllCategories}
                        onChange={(e) => setSearchAllCategories(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>All Categories</span>
                    </label>
                  </div>

                  <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px] font-bold">
                    {(['ALL', 'VISIBLE', 'HIDDEN'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setItemVisibility(v)}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          itemVisibility === v
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {v === 'ALL' ? 'All' : v === 'VISIBLE' ? 'Visible' : 'Hidden'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bulk Selection Action Bar */}
                {selectedItemIds.size > 0 && (
                  <div className="px-5 py-2.5 bg-blue-50 border-b border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-blue-900">
                      {selectedItemIds.size} item(s) selected
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {!searchAllCategories && activeServiceSubCategories.length > 0 && (
                        <div className="flex items-center gap-1">
                          <select
                            value={bulkMoveSubId}
                            onChange={(e) => setBulkMoveSubId(e.target.value)}
                            className="h-7 text-xs bg-white border border-blue-200 rounded-md px-2"
                          >
                            <option value="">General (No sub-category)</option>
                            {activeServiceSubCategories.map((sc) => (
                              <option key={sc.id} value={String(sc.id)}>
                                {sc.name}
                              </option>
                            ))}
                          </select>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={bulkBusy}
                            onClick={handleBulkMoveSubCategory}
                            className="h-7 text-[11px] bg-white"
                          >
                            Move
                          </Button>
                        </div>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={bulkBusy}
                        onClick={() => handleBulkVisibility(true)}
                        className="h-7 text-[11px] bg-white"
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Show
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={bulkBusy}
                        onClick={() => handleBulkVisibility(false)}
                        className="h-7 text-[11px] bg-white"
                      >
                        <EyeOff className="w-3 h-3 mr-1" />
                        Hide
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={bulkBusy}
                        onClick={handleBulkDelete}
                        className="h-7 text-[11px] text-red-600 border-red-200 bg-white hover:bg-red-50"
                      >
                        <Trash2 className="w-3 h-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                )}

                {/* Items Table with Inline Editing */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-[11px] text-slate-400 uppercase font-bold border-b border-slate-100 bg-slate-50/80">
                      <tr>
                        <th className="pl-5 pr-2 py-3 w-8">
                          <input
                            type="checkbox"
                            checked={
                              displayedItems.length > 0 &&
                              displayedItems.every((i) => selectedItemIds.has(i.id))
                            }
                            onChange={toggleSelectAllDisplayed}
                            aria-label="Select all items"
                          />
                        </th>
                        <th className="px-3 py-3">Item Name</th>
                        <th className="px-3 py-3">
                          {searchAllCategories ? 'Category / Sub-category' : 'Sub-category'}
                        </th>
                        <th className="px-3 py-3">
                          {searchAllCategories
                            ? 'Price / Weight'
                            : isKgService
                              ? 'Approx Weight (grams)'
                              : 'Price (₹)'}
                        </th>
                        <th className="px-3 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedItems.map((item) => {
                        const parentSvc = services.find(
                          (s) => Number(s.id) === item.serviceCategoryId,
                        );
                        const itemIsKg =
                          parentSvc?.rateUnit === '/kg' ||
                          item.serviceCategory?.rateUnit === 'KG';
                        const itemSubs = subCategories.filter(
                          (sc) => sc.serviceCategoryId === item.serviceCategoryId,
                        );
                        const currentVal = itemIsKg
                          ? String(item.approxWeightGrams ?? 350)
                          : String(item.price ?? 0);
                        const draftVal = itemDraftValues[item.id];
                        const isDirty = draftVal !== undefined && draftVal !== currentVal;

                        return (
                          <tr key={item.id} className="hover:bg-blue-50/30 transition-colors">
                            <td className="pl-5 pr-2 py-2.5">
                              <input
                                type="checkbox"
                                checked={selectedItemIds.has(item.id)}
                                onChange={() => toggleSelectItem(item.id)}
                                aria-label={`Select ${item.name}`}
                              />
                            </td>
                            <td className="px-3 py-2.5 font-bold text-slate-900">
                              <div>{item.name}</div>
                              <span className="text-[10px] font-mono text-slate-400">
                                {item.code} • {item.unit}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              {searchAllCategories ? (
                                <div className="space-y-0.5">
                                  <span className="text-[11px] font-bold text-blue-700 block">
                                    {parentSvc?.name || item.serviceCategory?.name}
                                  </span>
                                  <span className="text-[10px] text-slate-500">
                                    {item.subCategory || 'General'}
                                  </span>
                                </div>
                              ) : (
                                <select
                                  value={item.subCategoryId != null ? String(item.subCategoryId) : ''}
                                  onChange={(e) => handleQuickSubChange(item, e.target.value)}
                                  className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 max-w-[140px]"
                                >
                                  <option value="">General</option>
                                  {itemSubs.map((sc) => (
                                    <option key={sc.id} value={String(sc.id)}>
                                      {sc.name}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-slate-400">
                                  {itemIsKg ? '~' : '₹'}
                                </span>
                                <input
                                  type="number"
                                  min={itemIsKg ? 10 : 0}
                                  value={draftVal !== undefined ? draftVal : currentVal}
                                  onChange={(e) =>
                                    setItemDraftValues((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && isDirty) {
                                      handleInlineItemSave(item, itemIsKg);
                                    }
                                  }}
                                  className={`w-20 h-7 px-2 text-xs font-extrabold rounded-md border outline-none ${
                                    isDirty
                                      ? 'border-blue-500 bg-blue-50 text-blue-900'
                                      : 'border-slate-200 bg-white text-slate-900'
                                  }`}
                                />
                                <span className="text-[11px] text-slate-400">
                                  {itemIsKg ? 'g' : `/${item.unit}`}
                                </span>
                                {isDirty && (
                                  <button
                                    type="button"
                                    disabled={savingItemId === item.id}
                                    onClick={() => handleInlineItemSave(item, itemIsKg)}
                                    className="px-2 py-1 rounded-md bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 cursor-pointer"
                                  >
                                    {savingItemId === item.id ? '...' : 'Save'}
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => toggleCatalogItemStatus(item.id)}
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                                  item.isActive
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {item.isActive ? 'Visible' : 'Hidden'}
                              </button>
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-xs font-semibold px-2"
                                  onClick={() => {
                                    setItemToEdit(item);
                                    setIsItemModalOpen(true);
                                  }}
                                >
                                  <Edit3 className="w-3 h-3 mr-1" />
                                  Edit
                                </Button>
                                <button
                                  type="button"
                                  onClick={() => setItemToDelete(item)}
                                  className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                                  title="Delete Item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {displayedItems.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                            No items match this filter. Click &ldquo;Add Item&rdquo; above to add a new garment.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-12 text-center text-slate-400 text-sm">
                Select or create a service category to manage its pricing and items.
              </div>
            )}
          </Card>
        </div>
      ) : (
        /* Surcharges Tab */
        <Card className="rounded-2xl border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Surcharges &amp; Dynamic Modifier Rules
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automated pricing modifiers applied during checkout
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="text-xs font-semibold"
              onClick={() => {
                setSurchargeToEdit(null);
                setIsSurchargeModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Surcharge Rule
            </Button>
          </div>

          <div className="overflow-x-auto p-0">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] text-slate-400 uppercase font-bold border-b border-slate-100 bg-slate-50/80">
                <tr>
                  <th className="px-5 py-3 whitespace-nowrap">Rule Name</th>
                  <th className="px-5 py-3 whitespace-nowrap">Condition Trigger</th>
                  <th className="px-5 py-3 whitespace-nowrap">Surcharge / Modifier</th>
                  <th className="px-5 py-3 whitespace-nowrap text-center">Status</th>
                  <th className="px-5 py-3 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {surcharges.map((surcharge) => (
                  <tr key={surcharge.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                      {surcharge.rule}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{surcharge.trigger}</td>
                    <td className="px-5 py-3.5 font-extrabold text-blue-600 whitespace-nowrap">
                      {surcharge.modifier}
                    </td>
                    <td className="px-5 py-3.5 text-center whitespace-nowrap">
                      <button
                        onClick={() => toggleSurchargeStatus(surcharge.id)}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                          surcharge.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {surcharge.status} (Toggle)
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs font-semibold px-2"
                          onClick={() => {
                            setSurchargeToEdit(surcharge);
                            setIsSurchargeModalOpen(true);
                          }}
                        >
                          <Edit3 className="w-3 h-3 mr-1" />
                          Edit
                        </Button>
                        <button
                          onClick={() => setSurchargeToDelete(surcharge)}
                          className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                          title="Delete Rule"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Service Modal */}
      <ServiceModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setServiceToEdit(null);
        }}
        serviceToEdit={serviceToEdit}
      />

      {/* Catalog Item Modal */}
      <CatalogItemModal
        isOpen={isItemModalOpen}
        onClose={() => {
          setIsItemModalOpen(false);
          setItemToEdit(null);
        }}
        service={
          itemToEdit
            ? services.find((s) => Number(s.id) === itemToEdit.serviceCategoryId) || activeService
            : activeService
        }
        subCategories={
          itemToEdit
            ? subCategories.filter((sc) => sc.serviceCategoryId === itemToEdit.serviceCategoryId)
            : activeServiceSubCategories
        }
        itemToEdit={itemToEdit}
        onCreateSubCategory={
          activeService
            ? async (name) => {
                await addSubCategory({
                  serviceCategoryId: Number(
                    itemToEdit ? itemToEdit.serviceCategoryId : activeService.id,
                  ),
                  name,
                });
              }
            : undefined
        }
        onSave={async (payload) => {
          if (itemToEdit) {
            await updateCatalogItem(itemToEdit.id, payload);
          } else {
            await addCatalogItem(payload);
          }
        }}
      />

      {/* Surcharge Rule Modal */}
      <SurchargeModal
        isOpen={isSurchargeModalOpen}
        onClose={() => {
          setIsSurchargeModalOpen(false);
          setSurchargeToEdit(null);
        }}
        surchargeToEdit={surchargeToEdit}
      />

      {/* Delete Service Confirmation Modal */}
      <ConfirmModal
        isOpen={!!serviceToDelete}
        onClose={() => setServiceToDelete(null)}
        onConfirm={() => {
          if (serviceToDelete) {
            deleteService(serviceToDelete.id);
            setServiceToDelete(null);
          }
        }}
        title={`Delete Service Category "${serviceToDelete?.name || ''}"?`}
        description={`Are you sure you want to remove ${serviceToDelete?.name || 'this category'} from catalog? Customers will no longer be able to select this service.`}
        confirmText="Yes, Delete Service"
      />

      {/* Delete Item Confirmation Modal */}
      <ConfirmModal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        onConfirm={() => {
          if (itemToDelete) {
            deleteCatalogItem(itemToDelete.id);
            setItemToDelete(null);
          }
        }}
        title={`Remove Catalog Item "${itemToDelete?.name || ''}"?`}
        description={`This item will immediately disappear from Customer App and Website.`}
        confirmText="Yes, Remove Item"
      />

      {/* Delete Surcharge Confirmation Modal */}
      <ConfirmModal
        isOpen={!!surchargeToDelete}
        onClose={() => setSurchargeToDelete(null)}
        onConfirm={() => {
          if (surchargeToDelete) {
            deleteSurcharge(surchargeToDelete.id);
            setSurchargeToDelete(null);
          }
        }}
        title={`Delete Surcharge Rule?`}
        description={`Are you sure you want to delete rule "${surchargeToDelete?.rule || ''}" (${surchargeToDelete?.modifier || ''})?`}
        confirmText="Yes, Delete Rule"
      />
    </div>
  );
}
