import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { CatalogItem, ServiceCategory, SubCategory } from '@/types';

interface CatalogItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: ServiceCategory | null;
  subCategories: SubCategory[];
  itemToEdit?: CatalogItem | null;
  onSave: (payload: {
    serviceCategoryId: number;
    subCategoryId: number | null;
    subCategory: string | null;
    name: string;
    price: number;
    approxWeightGrams: number | null;
    unit: string;
    iconKey: string;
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

export const CatalogItemModal: React.FC<CatalogItemModalProps> = ({
  isOpen,
  onClose,
  service,
  subCategories,
  itemToEdit,
  onSave,
}) => {
  const isKg = service?.rateUnit === '/kg';
  const [name, setName] = useState('');
  const [subCategoryId, setSubCategoryId] = useState<string>('');
  const [price, setPrice] = useState<number>(0);
  const [approxWeightGrams, setApproxWeightGrams] = useState<string>('350');
  const [unit, setUnit] = useState('pc');
  const [iconKey, setIconKey] = useState('shirt');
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
      setIsActive(itemToEdit.isActive);
    } else {
      setName('');
      setSubCategoryId('');
      setPrice(isKg ? 0 : service?.ratePerKgOrItem || 40);
      setApproxWeightGrams(isKg ? '350' : '');
      setUnit(service?.rateUnit === '/pair' ? 'pair' : 'pc');
      setIconKey('shirt');
      setIsActive(true);
    }
  }, [itemToEdit, service, isKg, isOpen]);

  if (!service) return null;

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
        isActive,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={itemToEdit ? `Edit Item: ${itemToEdit.name}` : `Add Item under ${service.name}`}
      subtitle={
        isKg
          ? `Per-KG service (₹${service.ratePerKgOrItem}/kg) — set approximate garment weight watermark for customer estimate`
          : `Per-piece service — set item price & optional sub-category`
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
      <form onSubmit={handleSubmit} className="space-y-3">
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
            <label className="block text-xs font-semibold text-gray-700 mb-1">Sub-category</label>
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
          </div>

          {isKg ? (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Approx. Weight (grams)
              </label>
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
                className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Unit</label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
              placeholder="pc / pair / panel"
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
            <label className="block text-xs font-semibold text-gray-700 mb-1">Visibility</label>
            <select
              value={isActive ? 'true' : 'false'}
              onChange={(e) => setIsActive(e.target.value === 'true')}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5 font-semibold"
            >
              <option value="true">Active</option>
              <option value="false">Hidden</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
};
