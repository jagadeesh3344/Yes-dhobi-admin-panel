import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import {
  Bike,
  Store,
  User,
  Phone,
  Copy,
  Check,
  CheckCircle,
  Clock,
  Package,
  Truck,
  Sparkles,
  Image as ImageIcon,
  Scale,
  ExternalLink,
} from 'lucide-react';
import { Order, OrderStatus } from '@/types';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';

interface OrderFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  onOpenManage?: (order: Order) => void;
  onOpenImages?: (order: Order) => void;
}

export const OrderFlowModal: React.FC<OrderFlowModalProps> = ({
  isOpen,
  onClose,
  order,
  onOpenManage,
  onOpenImages,
}) => {
  const { riders, vendors, assignRiderToOrder, assignPartnerToOrder, updateOrderStatus } = useData();
  const { showToast } = useToast();

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedPickupRider, setSelectedPickupRider] = useState('');
  const [selectedDeliveryRider, setSelectedDeliveryRider] = useState('');
  const [selectedVendor, setSelectedVendor] = useState('');

  if (!order) return null;

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    showToast('Copied to Clipboard', `${label}: ${text}`, 'info');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Determine stage progression
  const status = order.status;

  const isLeg1Assigned = !!order.pickupRiderName && order.pickupRiderName !== 'Unassigned';
  const isPickedUp = [
    'Picked Up',
    'In Laundry',
    'Washing',
    'Ironing',
    'Quality Check',
    'Ready',
    'Out for Delivery',
    'Delivered',
  ].includes(status);
  const isDroppedAtHub = [
    'In Laundry',
    'Washing',
    'Ironing',
    'Quality Check',
    'Ready',
    'Out for Delivery',
    'Delivered',
  ].includes(status);
  const isReady = ['Ready', 'Out for Delivery', 'Delivered'].includes(status);
  const isOutForDelivery = ['Out for Delivery', 'Delivered'].includes(status);
  const isDelivered = status === 'Delivered';
  const isCancelled = status === 'Cancelled';
  const isLeg2Assigned = !!order.deliveryRiderName && order.deliveryRiderName !== 'Unassigned';

  // Get status color theme
  const getStatusBadge = (s: OrderStatus) => {
    switch (s) {
      case 'Delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Out for Delivery':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Ready':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'In Laundry':
      case 'Washing':
      case 'Ironing':
      case 'Quality Check':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Picked Up':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Assigned':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-orange-50 text-orange-700 border-orange-200';
    }
  };

  const handleQuickStatus = (newStatus: OrderStatus) => {
    updateOrderStatus(order.id, newStatus);
    showToast('Status Updated', `Order ${order.id} moved to "${newStatus}".`, 'success');
  };

  const handleAssignPickup = () => {
    if (!selectedPickupRider) return;
    assignRiderToOrder(order.id, selectedPickupRider, 'PICKUP');
    setSelectedPickupRider('');
  };

  const handleAssignDelivery = () => {
    if (!selectedDeliveryRider) return;
    assignRiderToOrder(order.id, selectedDeliveryRider, 'DELIVERY');
    setSelectedDeliveryRider('');
  };

  const handleAssignVendor = () => {
    if (!selectedVendor) return;
    assignPartnerToOrder(order.id, selectedVendor);
    setSelectedVendor('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Track Order — ${order.id}`}
      subtitle="Complete 2-Leg Journey Progression: Customer ➔ Pickup Rider ➔ Vendor Hub ➔ Delivery Rider ➔ Customer"
      maxWidth="4xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-slate-600">Real-Time Sync Active</span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenManage && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenManage(order);
                }}
              >
                Open Full Order Editor
              </Button>
            )}
            <Button size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
        {/* Top Summary Bar */}
        <div className="bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-slate-50 p-4 rounded-2xl border border-blue-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-slate-900 tracking-tight">{order.id}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(order.id, 'Order ID')}
                  className="text-slate-400 hover:text-blue-600 transition-colors p-0.5 rounded"
                  title="Copy Order ID"
                >
                  {copiedKey === 'Order ID' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadge(order.status)}`}>
                  {order.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Service: <strong className="text-slate-700">{order.serviceName}</strong> • {order.itemsCount} Items • Total: <strong className="text-emerald-700">₹{order.amount}</strong> ({order.paymentStatus})
              </p>
            </div>
          </div>

          {/* Customer mini card */}
          <div className="bg-white px-3.5 py-2 rounded-xl border border-slate-200 flex items-center gap-3 text-xs">
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              <User className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-800">{order.customerName}</span>
                {order.customerDisplayId && (
                  <span className="text-[10px] font-mono font-bold bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded border border-blue-200">
                    {order.customerDisplayId}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" />
                {order.customerPhone || 'No Phone'}
              </p>
            </div>
          </div>
        </div>

        {/* 2-Leg Journey Stepper - Only Showing Assigned Riders & Stages */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Assigned Logistics Pipeline
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">
              Only Showing Confirmed Booking Assignments
            </span>
          </div>

          {/* Stepper Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* LEG 1: PICKUP */}
            <div className={`p-4 rounded-xl border transition-all ${
              isDroppedAtHub
                ? 'bg-emerald-50/30 border-emerald-200'
                : isPickedUp
                ? 'bg-indigo-50/40 border-indigo-200 shadow-xs'
                : isLeg1Assigned
                ? 'bg-blue-50/40 border-blue-200'
                : 'bg-slate-50/60 border-slate-200'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  Leg 1 • Pickup
                </span>
                {isDroppedAtHub ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                    <CheckCircle className="w-3 h-3" /> Dropped at Hub
                  </span>
                ) : isPickedUp ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded-full">
                    <Bike className="w-3 h-3" /> In Transit to Hub
                  </span>
                ) : isLeg1Assigned ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-full">
                    <Clock className="w-3 h-3" /> Rider Assigned
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded-full">
                    Awaiting Assignment
                  </span>
                )}
              </div>

              {/* Pickup Rider Info */}
              <div className="space-y-2 text-xs">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Assigned Pickup Rider</p>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="font-bold text-slate-900 text-sm">
                      {order.pickupRiderName || order.riderName || 'Unassigned'}
                    </span>
                    {order.pickupRiderDisplayId && (
                      <span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded border border-amber-200">
                        {order.pickupRiderDisplayId}
                      </span>
                    )}
                  </div>
                  {order.pickupRiderPhone && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-400" /> {order.pickupRiderPhone}
                    </p>
                  )}
                  {order.pickupRiderDetails?.vehicle && (
                    <p className="text-[10px] text-slate-400">
                      Vehicle: {order.pickupRiderDetails.vehicle} {order.pickupRiderDetails.vehiclePlate ? `(${order.pickupRiderDetails.vehiclePlate})` : ''}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200/60 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Customer Pickup:</span>
                    <span className="font-semibold text-slate-800">
                      {isPickedUp ? (order.pickedUpAt || 'Picked Up ✓') : 'Awaiting Doorstep Pickup'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Hub Delivery:</span>
                    <span className="font-semibold text-slate-800">
                      {isDroppedAtHub ? 'Received at Facility ✓' : (isPickedUp ? 'In Transit to Hub' : 'Pending Hub Drop')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* VENDOR HUB PROCESSING */}
            <div className={`p-4 rounded-xl border transition-all ${
              isReady
                ? 'bg-purple-50/40 border-purple-200'
                : isDroppedAtHub
                ? 'bg-blue-50/50 border-blue-200 shadow-xs'
                : 'bg-slate-50/60 border-slate-200'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                  Vendor Hub • Processing
                </span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  isReady
                    ? 'bg-purple-100 text-purple-800'
                    : isDroppedAtHub
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-slate-100 text-slate-600'
                }`}>
                  {isReady ? 'Ready for Delivery ✓' : isDroppedAtHub ? status : 'Awaiting Arrival'}
                </span>
              </div>

              {/* Vendor Info */}
              <div className="space-y-2 text-xs">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Assigned Laundry Hub</p>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="font-bold text-slate-900 text-sm">
                      {order.partnerName || 'Not Assigned'}
                    </span>
                    {order.vendorDisplayId && (
                      <span className="text-[10px] font-mono font-bold bg-purple-50 text-purple-800 px-1.5 py-0.5 rounded border border-purple-200">
                        {order.vendorDisplayId}
                      </span>
                    )}
                  </div>
                  {order.vendorDetails?.phone && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-400" /> {order.vendorDetails.phone}
                    </p>
                  )}
                  {order.vendorDetails?.address && (
                    <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                      {order.vendorDetails.address}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200/60 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Wash & Care:</span>
                    <span className="font-semibold text-slate-800">
                      {['Washing', 'Ironing', 'Quality Check', 'Ready', 'Out for Delivery', 'Delivered'].includes(status) ? 'In Progress / Done' : 'Pending Arrival'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ready for Handover:</span>
                    <span className="font-semibold text-slate-800">
                      {isReady ? 'Ready for Delivery Rider ✓' : 'Processing'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* LEG 2: DELIVERY */}
            <div className={`p-4 rounded-xl border transition-all ${
              isDelivered
                ? 'bg-emerald-50/50 border-emerald-200 shadow-xs'
                : isOutForDelivery
                ? 'bg-amber-50/50 border-amber-200 shadow-xs'
                : isLeg2Assigned
                ? 'bg-blue-50/40 border-blue-200'
                : 'bg-slate-50/60 border-slate-200'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Leg 2 • Delivery
                </span>
                {isDelivered ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                    <CheckCircle className="w-3 h-3" /> Delivered
                  </span>
                ) : isOutForDelivery ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded-full">
                    <Truck className="w-3 h-3" /> Out for Delivery
                  </span>
                ) : isLeg2Assigned ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-full">
                    <Clock className="w-3 h-3" /> Rider Assigned
                  </span>
                ) : isReady ? (
                  <span className="text-[11px] font-bold text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded-full">
                    Awaiting Rider Assignment
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                    Assigned after Vendor processing
                  </span>
                )}
              </div>

              {/* Delivery Rider Info */}
              <div className="space-y-2 text-xs">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Assigned Delivery Rider</p>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="font-bold text-slate-900 text-sm">
                      {order.deliveryRiderName || (isReady ? 'Unassigned (Assign Below)' : 'Awaiting Vendor Completion')}
                    </span>
                    {order.deliveryRiderDisplayId && (
                      <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200">
                        {order.deliveryRiderDisplayId}
                      </span>
                    )}
                  </div>
                  {order.deliveryRiderPhone && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-400" /> {order.deliveryRiderPhone}
                    </p>
                  )}
                  {order.deliveryRiderDetails?.vehicle && (
                    <p className="text-[10px] text-slate-400">
                      Vehicle: {order.deliveryRiderDetails.vehicle} {order.deliveryRiderDetails.vehiclePlate ? `(${order.deliveryRiderDetails.vehiclePlate})` : ''}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200/60 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Hub Handover:</span>
                    <span className="font-semibold text-slate-800">
                      {isOutForDelivery || isDelivered ? 'Collected from Hub ✓' : (isReady ? 'Ready for Handover' : 'Awaiting Laundry')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Final Handover:</span>
                    <span className="font-semibold text-slate-800">
                      {isDelivered ? (order.deliveryDate || 'Delivered to Doorstep ✓') : (isOutForDelivery ? 'En Route to Doorstep' : 'Pending Delivery')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dispatch Controls - Directly Assigning Confirmed Riders */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Logistics Dispatch & Fast Stage Actions
            </h4>
            <span className="text-[11px] text-slate-400 font-medium">Assign or advance order legs</span>
          </div>

          {/* Clean 3-Card Dispatch Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Reassign Leg 1 Pickup Rider */}
            <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Bike className="w-3.5 h-3.5 text-blue-600" />
                    Leg 1 • Pickup Rider
                  </label>
                  <span className="text-[10px] text-slate-400">Customer ➔ Hub</span>
                </div>
                <select
                  value={selectedPickupRider}
                  onChange={(e) => setSelectedPickupRider(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">Select Pickup Rider...</option>
                  {riders.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.displayId || 'RDR'}) - {r.status}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                size="sm"
                className="w-full h-8 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-2xs transition-colors"
                onClick={handleAssignPickup}
                disabled={!selectedPickupRider}
              >
                Assign Pickup Rider
              </Button>
            </div>

            {/* Reassign Vendor Hub */}
            <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5 text-purple-600" />
                    Vendor Hub Facility
                  </label>
                  <span className="text-[10px] text-slate-400">Washing & Ironing</span>
                </div>
                <select
                  value={selectedVendor}
                  onChange={(e) => setSelectedVendor(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 font-medium focus:ring-2 focus:ring-purple-500 outline-none"
                >
                  <option value="">Select Vendor Hub...</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.displayId || 'VDR'}) - {v.zone}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                size="sm"
                className="w-full h-8 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-lg shadow-2xs transition-colors"
                onClick={handleAssignVendor}
                disabled={!selectedVendor}
              >
                Assign Vendor Hub
              </Button>
            </div>

            {/* Reassign Leg 2 Delivery Rider */}
            <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-emerald-600" />
                    Leg 2 • Delivery Rider
                  </label>
                  <span className="text-[10px] text-slate-400">Hub ➔ Customer</span>
                </div>
                <select
                  value={selectedDeliveryRider}
                  onChange={(e) => setSelectedDeliveryRider(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="">Select Delivery Rider...</option>
                  {riders.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.displayId || 'RDR'}) - {r.status}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                size="sm"
                className="w-full h-8 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-2xs transition-colors"
                onClick={handleAssignDelivery}
                disabled={!selectedDeliveryRider}
              >
                Assign Delivery Rider
              </Button>
            </div>
          </div>

          {/* Clothes Photos, Weight Breakdown & Vendor Verification */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Doorstep Clothes Photos &amp; Weight Verification
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenImages && (
                  <button
                    type="button"
                    onClick={() => onOpenImages(order)}
                    className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    <ImageIcon className="w-3 h-3" />
                    {(order.pickupPhotos?.length ?? 0) > 0
                      ? `Open Image Gallery (${order.pickupPhotos!.length})`
                      : 'View Images'}
                  </button>
                )}
                {order.vendorVerificationStatus === 'VERIFIED' ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Vendor Verified{order.vendorVerifiedAt ? ` • ${order.vendorVerifiedAt}` : ''}
                </span>
              ) : order.vendorVerificationStatus === 'FLAGGED' ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                  Vendor Flagged{order.vendorVerifiedNote ? `: ${order.vendorVerifiedNote}` : ''}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                  <Clock className="w-3.5 h-3.5" />
                  Vendor Verification Pending
                </span>
              )}
              </div>
            </div>

            {(order.categoryWeights?.length ?? 0) > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {order.categoryWeights!.map((cw, idx) => (
                  <div key={idx} className="bg-white px-3 py-2 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{cw.name}</span>
                      <span className="text-[10px] text-slate-500 ml-1.5">
                        {cw.rateUnit === 'KG'
                          ? `${cw.actualWeightKg ?? cw.estimatedWeightKg ?? 0} kg × ₹${cw.rate}/kg`
                          : `${cw.itemsCount} items`}
                      </span>
                    </div>
                    <span className="font-extrabold text-slate-900">₹{cw.subtotal}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Scale className="w-3.5 h-3.5 text-slate-400" />
                Est. Weight: {order.estimatedWeightKg ?? '—'} kg → Actual: <strong className="text-slate-900">{order.actualWeightKg ?? 'Pending'} {order.actualWeightKg ? 'kg' : ''}</strong>
              </span>
              {order.estimatedTotal != null && (
                <span>
                  Est. Total: ₹{order.estimatedTotal} → Final: <strong className="text-emerald-700">₹{order.amount}</strong>
                </span>
              )}
            </div>

            {(order.pickupPhotos?.length ?? 0) > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {order.pickupPhotos!.map((url, idx) => (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative block aspect-square rounded-lg overflow-hidden border border-slate-200 bg-white"
                    title="Open high-res photo in new tab"
                  >
                    <img src={url} alt={`Order garment ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <span className="absolute bottom-1.5 right-1.5 bg-slate-900/75 text-white text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      HD <ExternalLink className="w-2.5 h-2.5" />
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No doorstep clothes photos uploaded yet.</p>
            )}
          </div>

          {/* Quick Status Transition Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-500 mr-1">Fast Stage Advance:</span>
            {!isPickedUp && (
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleQuickStatus('Picked Up')}>
                Mark Picked Up (Leg 1)
              </Button>
            )}
            {!isDroppedAtHub && (
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleQuickStatus('In Laundry')}>
                Mark Dropped at Hub
              </Button>
            )}
            {status !== 'Washing' && isDroppedAtHub && !isReady && (
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleQuickStatus('Washing')}>
                Mark Washing
              </Button>
            )}
            {!isReady && (
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleQuickStatus('Ready')}>
                Mark Ready for Delivery
              </Button>
            )}
            {!isOutForDelivery && (
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleQuickStatus('Out for Delivery')}>
                Mark Out for Delivery (Leg 2)
              </Button>
            )}
            {!isDelivered && (
              <Button size="sm" variant="outline" className="h-7 text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200 font-bold" onClick={() => handleQuickStatus('Delivered')}>
                Mark Delivered ✓
              </Button>
            )}
            {!isCancelled && (
              <Button size="sm" variant="outline" className="h-7 text-xs text-rose-600 hover:bg-rose-50 border-rose-200 ml-auto" onClick={() => handleQuickStatus('Cancelled')}>
                Cancel Order
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
