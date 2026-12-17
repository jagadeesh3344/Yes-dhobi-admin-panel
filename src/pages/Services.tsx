import React, { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<ServiceCategory | null>(null);
  const [serviceToDelete, setServiceToDelete] = useState<ServiceCategory | null>(null);

  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedSubFilter, setSelectedSubFilter] = useState<string>('ALL');
  const [itemSearch, setItemSearch] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [editingSub, setEditingSub] = useState<SubCategory | null>(null);
  const [editingSubName, setEditingSubName] = useState('');
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<CatalogItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<CatalogItem | null>(null);

  const [isSurchargeModalOpen, setIsSurchargeModalOpen] = useState(false);
  const [surchargeToEdit, setSurchargeToEdit] = useState<SurchargeRule | null>(null);
  const [surchargeToDelete, setSurchargeToDelete] = useState<SurchargeRule | null>(null);

  useEffect(() => {
    if (!selectedServiceId && services.length > 0) {
      setSelectedServiceId(services[0].id);
    }
  }, [services, selectedServiceId]);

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
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.description.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [services, searchQuery]);

  const activeService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? services[0] ?? null,
    [services, selectedServiceId],
  );

  const activeServiceSubCategories = useMemo(
    () =>
      activeService
        ? subCategories.filter((sc) => sc.serviceCategoryId === Number(activeService.id))
        : [],
    [subCategories, activeService],
  );

  const activeServiceItems = useMemo(() => {
    if (!activeService) return [];
    return catalogItems.filter((it) => {
      if (it.serviceCategoryId !== Number(activeService.id)) return false;
      if (selectedSubFilter === 'GENERAL' && it.subCategory) return false;
      if (
        selectedSubFilter !== 'ALL' &&
        selectedSubFilter !== 'GENERAL' &&
        it.subCategory !== selectedSubFilter
      ) {
        return false;
      }
      if (itemSearch.trim()) {
        const q = itemSearch.trim().toLowerCase();
        return (
          it.name.toLowerCase().includes(q) ||
          (it.subCategory ?? '').toLowerCase().includes(q) ||
          it.code.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalogItems, activeService, selectedSubFilter, itemSearch]);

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

  const isKgService = activeService?.rateUnit === '/kg';

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Product Catalog & Pricing Matrix</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage Categories (Per-KG & Per-Piece rates), Sub-categories, and Garment Items — updates sync live to Customer App & Website.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search services..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs bg-white w-full"
            />
          </div>
          <Button
            size="sm"
            onClick={() => {
              setServiceToEdit(null);
              setIsModalOpen(true);
            }}
            className="shrink-0"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Category
          </Button>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredServices.map((service) => {
          const Icon = getServiceIcon(service.iconName);
          const isSelected = activeService?.id === service.id;
          const catItemCount = catalogItems.filter((i) => i.serviceCategoryId === Number(service.id)).length;
          return (
            <Card
              key={service.id}
              onClick={() => {
                setSelectedServiceId(service.id);
                setSelectedSubFilter('ALL');
              }}
              className={`flex flex-col rounded-2xl shadow-2xs transition-all group cursor-pointer ${
                isSelected ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200 hover:border-blue-300'
              }`}
            >
              <CardContent className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div
                      className={`p-3 rounded-2xl transition-colors ${
                        isSelected
                          ? 'bg-blue-600 text-white'
                          : 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white'
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          service.rateUnit === '/kg'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {service.rateUnit === '/kg' ? 'Weight (/kg)' : `Piece (${service.rateUnit})`}
                      </span>
                      <button
                        onClick={() => toggleServiceStatus(service.id)}
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                          service.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {service.status}
                      </button>
                    </div>
                  </div>

                  <h4 className="text-base font-bold text-slate-900 mb-1">{service.name}</h4>
                  <p className="text-xs text-slate-500 mb-4 line-clamp-2">{service.description}</p>

                  <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">
                        {service.rateUnit === '/kg' ? 'Rate per 1 KG:' : 'Base Rate:'}
                      </span>
                      <span className="font-extrabold text-slate-900">
                        ₹{service.ratePerKgOrItem}
                        {service.rateUnit}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Catalog Items:</span>
                      <span className="font-bold text-slate-700">{catItemCount || service.itemCount || 0} items</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Turnaround Time:</span>
                      <span className="font-bold text-blue-600">{service.leadTimeHours} Hours SLA</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs font-semibold"
                    onClick={() => {
                      setServiceToEdit(service);
                      setIsModalOpen(true);
                    }}
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1" />
                    Edit Rate
                  </Button>
                  <button
                    onClick={() => setServiceToDelete(service)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                    title="Delete Service"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Category -> Sub-category -> Items Product Manager */}
      {activeService && (
        <Card className="rounded-2xl border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50/70">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {activeService.name} — Sub-categories & Items
                </h3>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  ₹{activeService.ratePerKgOrItem}
                  {activeService.rateUnit}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isKgService
                  ? 'Per-KG category: items show an approximate weight watermark (no per-piece price). Customers & riders price by KG.'
                  : 'Per-piece category: each item carries its own unit price.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  placeholder="Search items..."
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  className="pl-8 h-8 text-xs bg-white"
                />
              </div>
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

          {/* Sub-categories management bar */}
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
                All ({catalogItems.filter((i) => i.serviceCategoryId === Number(activeService.id)).length})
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
                  <div key={sc.id} className="inline-flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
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
                      className="text-[11px] font-bold text-blue-700 px-1.5"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSub(null)}
                      className="text-[11px] text-slate-500 px-1"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div key={sc.id} className="inline-flex items-center rounded-full bg-slate-100 overflow-hidden">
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
                      className="px-1.5 py-1 text-slate-500 hover:text-blue-600 text-[11px]"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      title="Delete Sub-category"
                      onClick={() => deleteSubCategory(sc.id)}
                      className="pr-2 py-1 text-slate-400 hover:text-red-600 text-[11px]"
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
                className="h-8 w-40 text-xs bg-white"
              />
              <Button type="submit" variant="outline" size="sm" className="h-8 text-xs font-semibold">
                <Plus className="w-3 h-3 mr-1" />
                Add Sub-category
              </Button>
            </form>
          </div>

          {/* Items table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] text-slate-400 uppercase font-bold border-b border-slate-100 bg-slate-50/80">
                <tr>
                  <th className="px-5 py-3">Item Name</th>
                  <th className="px-5 py-3">Sub-category</th>
                  <th className="px-5 py-3">
                    {isKgService ? 'Approx Weight Watermark' : 'Unit Price'}
                  </th>
                  <th className="px-5 py-3 text-center">Visibility</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeServiceItems.map((item) => (
                  <tr key={item.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="px-5 py-3 font-bold text-slate-900">
                      <div>{item.name}</div>
                      <span className="text-[10px] font-mono text-slate-400">{item.code}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {item.subCategory ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                          <Tag className="w-3 h-3 text-slate-400" />
                          {item.subCategory}
                        </span>
                      ) : (
                        <span className="text-slate-400">General</span>
                      )}
                    </td>
                    <td className="px-5 py-3 font-extrabold">
                      {isKgService ? (
                        <span className="inline-flex items-center gap-1 text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                          <Scale className="w-3 h-3" />
                          {item.approxWeightGrams ? `~${item.approxWeightGrams}g approx` : '~350g default'}
                        </span>
                      ) : (
                        <span className="text-slate-900">
                          ₹{item.price} / {item.unit}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-center">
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
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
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
                          className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                          title="Delete Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {activeServiceItems.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                      No items found in this filter. Click &ldquo;Add Item&rdquo; to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Surcharges Table */}
      <Card className="rounded-2xl border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-900">Surcharges & Dynamic Modifier Rules</h3>
            <p className="text-xs text-slate-500 mt-0.5">Automated pricing multipliers applied during checkout</p>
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
                  <td className="px-5 py-3.5 font-bold text-slate-900 whitespace-nowrap">{surcharge.rule}</td>
                  <td className="px-5 py-3.5 text-slate-600">{surcharge.trigger}</td>
                  <td className="px-5 py-3.5 font-extrabold text-blue-600 whitespace-nowrap">{surcharge.modifier}</td>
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
        service={activeService}
        subCategories={activeServiceSubCategories}
        itemToEdit={itemToEdit}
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
