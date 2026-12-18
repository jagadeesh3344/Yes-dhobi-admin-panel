import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { CatalogItem, ServiceCategory, SubCategory } from '@/types';
import { Plus } from 'lucide-react';

interface CatalogItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: ServiceCategory | null;
  subCategories: SubCategory[];
  itemToEdit?: CatalogItem | null;
  onCreateSubCategory?: (name: string) => Promise<SubCategory | void>;
  onSave: (payload: {
    serviceCategoryId: number;
    subCategoryId: number | null;
    subCategory: string | null;
    name: string;
    price: number;
    approxWeightGrams: number | null;
    unit: string;
    iconKey: string;
    sortOrder?: number;
    isActive: boolean;
  }) => Promise<void> | void;
}

const ICON_KEYS = [
  { value: 'shirt', label: 'Shirt / Top' },
  { value: 'tshirt', label: 'T-Shirt' },
  { value: 'jeans', label: 'Jeans / Pants' },
  { value: 'saree', label: 'Saree / Ethnic' },
  { value: 'suit', label: 'Suit / Blazer' },
  { value: 'bedsheet', label: 'Bedsheet / Linen' },
  { value: 'towel', label: 'Towel' },
  { value: 'shoe', label: 'Shoes / Footwear' },
  { value: 'sparkles', label: 'Delicate / Special' },
];

const WEIGHT_PRESETS = [
  { label: '200g (T-Shirt)', grams: 200 },
  { label: '250g (Shirt)', grams: 250 },
  { label: '500g (Saree)', grams: 500 },
  { label: '560g (Jeans)', grams: 560 },
  { label: '950g (Bedsheet)', grams: 950 },
];

export const CatalogItemModal: React.FC<CatalogItemModalProps> = ({
  isOpen,
  onClose,
  service,
  subCategories,
  itemToEdit,
  onCreateSubCategory,
  onSave,
}) => {
  const isKg = service?.rateUnit === '/kg';
  const [name, setName] = useState('');
  const [subCategoryId, setSubCategoryId] = useState<string>('');
  const [showQuickSub, setShowQuickSub] = useState(false);
  const [quickSubName, setQuickSubName] = useState('');
  const [pendingSelectSubName, setPendingSelectSubName] = useState<string | null>(null);
  const [creatingSub, setCreatingSub] = useState(false);
  const [price, setPrice] = useState<number>(0);
  const [approxWeightGrams, setApproxWeightGrams] = useState<string>('350');
  const [unit, setUnit] = useState('pc');
  const [iconKey, setIconKey] = useState('shirt');
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (itemToEdit) {
      setName(itemToEdit.name);
      setSubCategoryId(itemToEdit.subCategoryId != null ? String(itemToEdit.subCategoryId) : '');
      setPrice(itemToEdit.price);
      setApproxWeightGrams(itemToEdit.approxWeightGrams != null ? String(itemToEdit.approxWeightGrams) : '');
      setUnit(itemToEdit.unit || 'pc');
      setIconKey(itemToEdit.iconKey || 'shirt');
      setSortOrder(itemToEdit.sortOrder || 1);
      setIsActive(itemToEdit.isActive);
    } else {
      setName('');
      setSubCategoryId('');
      setPrice(isKg ? 0 : service?.ratePerKgOrItem || 40);
      setApproxWeightGrams(isKg ? '350' : '');
      setUnit(service?.rateUnit === '/pair' ? 'pair' : 'pc');
      setIconKey('shirt');
      setSortOrder(10);
      setIsActive(true);
    }
    setShowQuickSub(false);
    setQuickSubName('');
    setPendingSelectSubName(null);
  }, [itemToEdit, service, isKg, isOpen]);

  useEffect(() => {
    if (!pendingSelectSubName) return;
    const found = subCategories.find(
      (s) => s.name.toLowerCase() === pendingSelectSubName.toLowerCase(),
    );
    if (found) {
      setSubCategoryId(String(found.id));
      setPendingSelectSubName(null);
    }
  }, [subCategories, pendingSelectSubName]);

  if (!service) return null;

  const handleQuickCreateSub = async () => {
    const trimmed = quickSubName.trim();
    if (!trimmed || !onCreateSubCategory || creatingSub) return;
    setCreatingSub(true);
    try {
      setPendingSelectSubName(trimmed);
      const created = await onCreateSubCategory(trimmed);
      if (created && typeof created.id === 'number') {
        setSubCategoryId(String(created.id));
        setPendingSelectSubName(null);
      }
      setQuickSubName('');
      setShowQuickSub(false);
    } finally {
      setCreatingSub(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const selectedSub = subCategories.find((s) => String(s.id) === subCategoryId) || null;
      await onSave({
        serviceCategoryId: Number(service.id),
        subCategoryId: selectedSub ? selectedSub.id : null,
        subCategory: selectedSub ? selectedSub.name : null,
        name: name.trim(),
        price: isKg ? 0 : Number(price || 0),
        approxWeightGrams: approxWeightGrams.trim() ? Number(approxWeightGrams) : null,
        unit: unit.trim() || 'pc',
        iconKey,
        sortOrder: Number(sortOrder || 0),
        isActive,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const estItemRupees =
    isKg && approxWeightGrams.trim()
      ? Math.round((Number(approxWeightGrams) / 1000) * service.ratePerKgOrItem)
      : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={itemToEdit ? `Edit Item: ${itemToEdit.name}` : `Add Item under ${service.name}`}
      subtitle={
        isKg
          ? `Per-KG category (₹${service.ratePerKgOrItem}/kg) — set approximate weight watermark for customer estimate`
          : `Per-piece category — configure price, sub-category, unit & display order`
      }
      maxWidth="md"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={saving} onClick={handleSubmit}>
            {saving ? 'Saving...' : itemToEdit ? 'Save Item' : 'Add Item'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Item Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            placeholder="e.g. Jeans, Silk Saree, Blazer"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-gray-700">Sub-category</label>
              {onCreateSubCategory && (
                <button
                  type="button"
                  onClick={() => setShowQuickSub(!showQuickSub)}
                  className="text-[11px] font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>New</span>
                </button>
              )}
            </div>
            <select
              value={subCategoryId}
              onChange={(e) => setSubCategoryId(e.target.value)}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            >
              <option value="">General (No sub-category)</option>
              {subCategories.map((sc) => (
                <option key={sc.id} value={String(sc.id)}>
                  {sc.name}
                </option>
              ))}
            </select>
            {showQuickSub && (
              <div className="flex items-center gap-1.5 mt-1.5">
                <input
                  type="text"
                  value={quickSubName}
                  onChange={(e) => setQuickSubName(e.target.value)}
                  placeholder="Sub-category name..."
                  className="flex-1 text-xs border border-blue-300 rounded-md px-2 py-1"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={creatingSub || !quickSubName.trim()}
                  onClick={handleQuickCreateSub}
                  className="h-7 text-[11px] px-2.5"
                >
                  Add
                </Button>
              </div>
            )}
          </div>

          {isKg ? (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-700">
                  Approx. Weight (grams)
                </label>
                {estItemRupees !== null && !Number.isNaN(estItemRupees) && (
                  <span className="text-[10px] font-bold text-indigo-700">
                    ~₹{estItemRupees} est.
                  </span>
                )}
              </div>
              <input
                type="number"
                min="10"
                max="25000"
                value={approxWeightGrams}
                onChange={(e) => setApproxWeightGrams(e.target.value)}
                className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
                placeholder="e.g. 560 for Jeans"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Item Price (₹) *</label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5 font-bold"
              />
            </div>
          )}
        </div>

        {isKg && (
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block mb-1">
              Quick Weight Presets:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {WEIGHT_PRESETS.map((preset) => (
                <button
                  key={preset.grams}
                  type="button"
                  onClick={() => setApproxWeightGrams(String(preset.grams))}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                    approxWeightGrams === String(preset.grams)
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Unit</label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
              placeholder="pc / pair"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Icon</label>
            <select
              value={iconKey}
              onChange={(e) => setIconKey(e.target.value)}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            >
              {ICON_KEYS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Order</label>
            <input
              type="number"
              min="0"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Visibility</label>
            <select
              value={isActive ? 'true' : 'false'}
              onChange={(e) => setIsActive(e.target.value === 'true')}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5 font-semibold"
            >
              <option value="true">Visible</option>
              <option value="false">Hidden</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
};
