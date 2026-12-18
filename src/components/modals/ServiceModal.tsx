import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { ServiceCategory } from '@/types';
import { useData } from '@/context/DataContext';
import { WashingMachine, Shirt, Wind, Sparkles, Droplets, Home, Scale, Tag } from 'lucide-react';

interface ServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  serviceToEdit?: ServiceCategory | null;
}

const ICON_OPTIONS = [
  { value: 'WashingMachine', label: 'Washer', Icon: WashingMachine },
  { value: 'Shirt', label: 'Garment', Icon: Shirt },
  { value: 'Wind', label: 'Steam/Iron', Icon: Wind },
  { value: 'Sparkles', label: 'Dry Clean', Icon: Sparkles },
  { value: 'Droplets', label: 'Aqua / Care', Icon: Droplets },
  { value: 'Home', label: 'Household', Icon: Home },
];

export const ServiceModal: React.FC<ServiceModalProps> = ({ isOpen, onClose, serviceToEdit }) => {
  const { addService, updateService } = useData();

  const [name, setName] = useState('');
  const [ratePerKgOrItem, setRatePerKgOrItem] = useState(100);
  const [rateUnit, setRateUnit] = useState<'/kg' | '/item' | '/pair' | '/spot'>('/kg');
  const [leadTimeHours, setLeadTimeHours] = useState(24);
  const [sortOrder, setSortOrder] = useState(1);
  const [iconName, setIconName] = useState('WashingMachine');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (serviceToEdit) {
      setName(serviceToEdit.name);
      setRatePerKgOrItem(serviceToEdit.ratePerKgOrItem);
      setRateUnit(serviceToEdit.rateUnit);
      setLeadTimeHours(serviceToEdit.leadTimeHours);
      setSortOrder(serviceToEdit.sortOrder ?? 1);
      setIconName(serviceToEdit.iconName || 'WashingMachine');
      setStatus(serviceToEdit.status);
      setDescription(serviceToEdit.description);
    } else {
      setName('');
      setRatePerKgOrItem(100);
      setRateUnit('/kg');
      setLeadTimeHours(24);
      setSortOrder(10);
      setIconName('WashingMachine');
      setStatus('Active');
      setDescription('');
    }
  }, [serviceToEdit, isOpen]);

  const isKg = rateUnit === '/kg';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (serviceToEdit) {
      updateService(serviceToEdit.id, {
        name: name.trim(),
        ratePerKgOrItem: Number(ratePerKgOrItem),
        rateUnit,
        leadTimeHours: Number(leadTimeHours),
        sortOrder: Number(sortOrder),
        iconName,
        status,
        description: description.trim(),
      });
    } else {
      addService({
        name: name.trim(),
        ratePerKgOrItem: Number(ratePerKgOrItem),
        rateUnit,
        leadTimeHours: Number(leadTimeHours),
        sortOrder: Number(sortOrder),
        iconName,
        status,
        description:
          description.trim() ||
          (isKg
            ? 'Priced by total bag weight in KG.'
            : 'Priced per garment item.'),
      });
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={serviceToEdit ? `Category Settings: ${serviceToEdit.name}` : 'Add New Service Category'}
      subtitle="Configure billing type (Per-KG vs Per-Piece), live price, visibility, icon, and display order"
      maxWidth="md"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit}>
            {serviceToEdit ? 'Save Category Changes' : 'Create Category'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Category Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            placeholder="e.g. Wash & Fold, Dry Cleaning, Sofa Spa"
          />
          {serviceToEdit?.code && (
            <span className="text-[10px] font-mono text-slate-400 mt-1 block">
              Code: {serviceToEdit.code}
            </span>
          )}
        </div>

        {/* Pricing Model Cards */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">Pricing Mode</label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setRateUnit('/kg')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                isKg
                  ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Scale className="w-3.5 h-3.5 text-blue-600" />
                <span>Per Kilogram (/kg)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                Bag weight rate; items show approx weight watermark.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                if (rateUnit === '/kg') setRateUnit('/item');
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                !isKg
                  ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Tag className="w-3.5 h-3.5 text-amber-600" />
                <span>Per Piece / Unit</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                Each item carries its own piece/pair/spot price.
              </p>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {isKg ? 'Rate per 1 KG (₹) *' : 'Starting / Base Price (₹) *'}
            </label>
            <input
              type="number"
              min="0"
              required
              value={ratePerKgOrItem}
              onChange={(e) => setRatePerKgOrItem(Number(e.target.value))}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5 font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Unit Label</label>
            <select
              value={rateUnit}
              onChange={(e) => setRateUnit(e.target.value as ServiceCategory['rateUnit'])}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            >
              <option value="/kg">Per Kilogram (/kg)</option>
              <option value="/item">Per Garment Item (/item)</option>
              <option value="/pair">Per Pair (/pair)</option>
              <option value="/spot">Per Treatment (/spot)</option>
            </select>
          </div>
        </div>

        {/* Icon Picker */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">Category Icon</label>
          <div className="grid grid-cols-6 gap-2">
            {ICON_OPTIONS.map(({ value, label, Icon }) => {
              const selected = iconName === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setIconName(value)}
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-[10px] font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                      : 'border-gray-200 bg-white text-slate-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-1" />
                  <span className="truncate max-w-full">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">SLA (Hours)</label>
            <input
              type="number"
              min="1"
              value={leadTimeHours}
              onChange={(e) => setLeadTimeHours(Number(e.target.value))}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Display Order</label>
            <input
              type="number"
              min="1"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Visibility</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
              className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5 font-semibold"
            >
              <option value="Active">Visible</option>
              <option value="Inactive">Hidden</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Customer Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full text-xs bg-white border border-gray-200 rounded-lg p-2.5"
            placeholder="Briefly describe what this service includes..."
          />
        </div>
      </form>
    </Modal>
  );
};
