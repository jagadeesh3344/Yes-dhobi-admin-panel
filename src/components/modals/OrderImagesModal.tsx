import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ExternalLink,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Clock,
  Scale,
  Bike,
  Store,
  Phone,
  Download,
  Activity,
  Edit3,
} from 'lucide-react';
import { Order } from '@/types';
import { useData } from '@/context/DataContext';
import { Button } from '@/components/ui/button';

interface OrderImagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  onOpenTrackFlow?: (order: Order) => void;
  onOpenManage?: (order: Order) => void;
}

const ZOOM_STEPS = [1, 1.75, 2.5] as const;

export const OrderImagesModal: React.FC<OrderImagesModalProps> = ({
  isOpen,
  onClose,
  order,
  onOpenTrackFlow,
  onOpenManage,
}) => {
  const { refreshOrderById } = useData();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [zoomIndex, setZoomIndex] = useState(0);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  const categorizedPhotos = useMemo(() => {
    const tagged: Array<{ url: string; categoryCode: string; categoryName: string }> = [];
    const seen = new Set<string>();
    for (const cw of order?.categoryWeights ?? []) {
      for (const u of cw.photos ?? []) {
        if (!u || seen.has(u)) continue;
        seen.add(u);
        tagged.push({ url: u, categoryCode: cw.code, categoryName: cw.name });
      }
    }
    for (const u of order?.pickupPhotos ?? []) {
      if (!u || seen.has(u)) continue;
      seen.add(u);
      tagged.push({ url: u, categoryCode: 'general', categoryName: 'Order Photos' });
    }
    return tagged;
  }, [order]);

  const categoryPhotoTabs = useMemo(() => {
    const counts = new Map<string, { code: string; name: string; count: number }>();
    for (const p of categorizedPhotos) {
      if (p.categoryCode === 'general') continue;
      const prev = counts.get(p.categoryCode);
      if (prev) prev.count += 1;
      else counts.set(p.categoryCode, { code: p.categoryCode, name: p.categoryName, count: 1 });
    }
    return [...counts.values()];
  }, [categorizedPhotos]);

  const visibleEntries = useMemo(() => {
    if (selectedCategoryFilter === 'ALL') return categorizedPhotos;
    return categorizedPhotos.filter((p) => p.categoryCode === selectedCategoryFilter);
  }, [categorizedPhotos, selectedCategoryFilter]);

  const photos = useMemo(() => visibleEntries.map((p) => p.url), [visibleEntries]);
  const safeIndex = photos.length > 0 ? Math.min(selectedIndex, photos.length - 1) : 0;
  const activeEntry = visibleEntries[safeIndex];
  const activePhoto = photos[safeIndex];
  const zoomScale = ZOOM_STEPS[zoomIndex] ?? 1;

  const syncLatestOrder = useCallback(async () => {
    if (!order?.id) return;
    setIsSyncing(true);
    try {
      await refreshOrderById(order.id);
    } finally {
      setIsSyncing(false);
    }
  }, [order?.id, refreshOrderById]);

  // Reset viewer state when switching orders
  useEffect(() => {
    if (!isOpen) return;
    setSelectedCategoryFilter('ALL');
    setSelectedIndex(0);
    setZoomIndex(0);
    setRotationDeg(0);
    setBrokenUrls({});
  }, [isOpen, order?.id]);

  // Fetch latest snapshot immediately on open + auto-poll every 3s while open
  useEffect(() => {
    if (!isOpen || !order?.id) return;
    void syncLatestOrder();
    const timer = setInterval(() => {
      void refreshOrderById(order.id);
    }, 3000);
    return () => clearInterval(timer);
  }, [isOpen, order?.id, refreshOrderById, syncLatestOrder]);

  // Keyboard navigation + Escape close
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setSelectedIndex((prev) => (prev + 1) % photos.length);
        setZoomIndex(0);
        setRotationDeg(0);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setSelectedIndex((prev) => (prev - 1 + photos.length) % photos.length);
        setZoomIndex(0);
        setRotationDeg(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, photos.length]);

  if (!isOpen || !order) return null;

  const selectPhoto = (index: number) => {
    setSelectedIndex(index);
    setZoomIndex(0);
    setRotationDeg(0);
  };

  const handleNext = () => {
    if (photos.length <= 1) return;
    selectPhoto((safeIndex + 1) % photos.length);
  };

  const handlePrev = () => {
    if (photos.length <= 1) return;
    selectPhoto((safeIndex - 1 + photos.length) % photos.length);
  };

  const handleZoomToggle = () => {
    setZoomIndex((prev) => (prev + 1) % ZOOM_STEPS.length);
  };

  const isVendorVerified = order.vendorVerificationStatus === 'VERIFIED';
  const isVendorFlagged = order.vendorVerificationStatus === 'FLAGGED';
  const hasCategories = (order.categoryWeights?.length ?? 0) > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-2 sm:p-4 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-images-modal-title"
    >
      <div
        className="relative flex w-full max-w-5xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  id="order-images-modal-title"
                  className="text-base font-extrabold text-slate-900 tracking-tight"
                >
                  Clothes Inspection &bull; {order.id}
                </h3>
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  {photos.length} {photos.length === 1 ? 'Photo' : 'Photos'}
                </span>
                {isVendorVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    <CheckCircle className="h-3 w-3" />
                    Vendor Verified
                  </span>
                ) : isVendorFlagged ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                    <AlertTriangle className="h-3 w-3" />
                    Vendor Flagged
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                    <Clock className="h-3 w-3" />
                    Pending Vendor Check
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {order.customerName}
                {order.customerPhone ? ` • ${order.customerPhone}` : ''}
                {order.status ? ` • Stage: ${order.status}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={syncLatestOrder}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-60"
              title="Fetch newest uploaded photos"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-indigo-600' : 'text-slate-500'}`} />
              <span>{isSyncing ? 'Syncing...' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Verification Context Cards for Support */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Weight & Pricing */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Scale className="h-3.5 w-3.5 text-indigo-600" />
                  Weight &amp; Bill Check
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    order.paymentStatus === 'Paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.paymentMethod} &bull; {order.paymentStatus}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-slate-700">
                <span>
                  Est: <strong>{order.estimatedWeightKg ?? '—'} kg</strong> &rarr; Confirmed:{' '}
                  <strong className="text-slate-900">
                    {order.actualWeightKg ? `${order.actualWeightKg} kg` : 'Pending'}
                  </strong>
                </span>
                <span>
                  Items: <strong>{order.itemsCount}</strong>
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {order.estimatedTotal != null && order.estimatedTotal !== order.amount
                  ? `Est. ₹${order.estimatedTotal} → Final `
                  : 'Total Bill: '}
                <strong className="text-emerald-700 text-sm">₹{order.amount}</strong>
              </p>
              {order.weightConfirmedAt && (
                <p className="text-[10px] text-slate-400">
                  Confirmed at {order.weightConfirmedAt}
                </p>
              )}
            </div>

            {/* Pickup Rider */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Bike className="h-3.5 w-3.5 text-blue-600" />
                Pickup Rider (Photo Uploader)
              </span>
              <p className="text-xs font-bold text-slate-900">
                {order.pickupRiderName || order.riderName || 'Unassigned'}
                {order.pickupRiderDisplayId ? (
                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] text-amber-800">
                    {order.pickupRiderDisplayId}
                  </span>
                ) : null}
              </p>
              {order.pickupRiderPhone ? (
                <p className="inline-flex items-center gap-1 text-xs text-slate-600">
                  <Phone className="h-3 w-3 text-slate-400" />
                  {order.pickupRiderPhone}
                </p>
              ) : (
                <p className="text-[11px] text-slate-400">Phone not available</p>
              )}
              {order.pickedUpAt && (
                <p className="text-[10px] text-slate-400">Picked up at {order.pickedUpAt}</p>
              )}
            </div>

            {/* Vendor Inspection */}
            <div
              className={`rounded-xl border p-3 space-y-1.5 ${
                isVendorFlagged
                  ? 'border-rose-200 bg-rose-50/70'
                  : isVendorVerified
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Store className="h-3.5 w-3.5 text-purple-600" />
                Vendor Hub Verification
              </span>
              <p className="text-xs font-bold text-slate-900">
                {order.partnerName || 'Not Assigned'}
                {order.vendorDisplayId ? (
                  <span className="ml-1.5 rounded bg-purple-100 px-1.5 py-0.5 font-mono text-[10px] text-purple-800">
                    {order.vendorDisplayId}
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-slate-700">
                {isVendorVerified
                  ? `Verified${order.vendorVerifiedAt ? ` on ${order.vendorVerifiedAt}` : ''}`
                  : isVendorFlagged
                    ? `Flagged${order.vendorVerifiedNote ? `: "${order.vendorVerifiedNote}"` : ''}`
                    : 'Waiting for vendor to inspect & verify images'}
              </p>
            </div>
          </div>

          {/* Per-Category Breakdown Chips */}
          {hasCategories && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Breakdown:
              </span>
              {order.categoryWeights!.map((cw, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                >
                  <strong className="text-slate-900">{cw.name}</strong>
                  <span className="text-slate-500">
                    {cw.rateUnit === 'KG'
                      ? `${cw.actualWeightKg ?? cw.estimatedWeightKg ?? 0} kg × ₹${cw.rate}/kg`
                      : `${cw.itemsCount} ${cw.itemsCount === 1 ? 'pc' : 'pcs'}`}
                  </span>
                  <strong className="text-indigo-700">₹{cw.subtotal}</strong>
                </span>
              ))}
            </div>
          )}

          {/* Main Photo Stage + Neat Thumbnail Grid */}
          {photos.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-xs border border-slate-200">
                <ImageIcon className="h-7 w-7 text-slate-400" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">No Clothes Photos Uploaded Yet</h4>
              <p className="mt-1.5 max-w-md text-xs text-slate-500 leading-relaxed">
                As soon as the pickup rider captures clothes photos at the customer&apos;s doorstep and submits verification, the images appear here automatically.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={syncLatestOrder}
                disabled={isSyncing}
                className="mt-4 text-xs font-semibold"
              >
                <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                Check for Uploaded Photos
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Primary Inspection Stage */}
              <div className="lg:col-span-8 flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                {/* Stage Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs text-slate-200">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">
                      Photo {safeIndex + 1} of {photos.length}
                    </span>
                    {activeEntry && activeEntry.categoryCode !== 'general' && (
                      <span className="rounded-full bg-indigo-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                        {activeEntry.categoryName}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
                      disabled={zoomIndex === 0}
                      className="rounded-md bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                      title="Zoom out"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomToggle}
                      className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
                      title="Cycle zoom level"
                    >
                      {Math.round(zoomScale * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomIndex((z) => Math.min(ZOOM_STEPS.length - 1, z + 1))}
                      disabled={zoomIndex === ZOOM_STEPS.length - 1}
                      className="rounded-md bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                      title="Zoom in"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                      className="rounded-md bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 cursor-pointer"
                      title="Rotate 90°"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <a
                      href={activePhoto}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-500 transition-colors"
                      title="Open original HD photo in new tab"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Open HD
                    </a>
                    <a
                      href={activePhoto}
                      download={`order-${order.id}-photo-${safeIndex + 1}.jpg`}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700 transition-colors"
                      title="Download photo"
                    >
                      <Download className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Image Viewport */}
                <div className="relative flex h-[360px] sm:h-[430px] items-center justify-center overflow-auto bg-slate-950 p-3">
                  {brokenUrls[activePhoto] ? (
                    <div className="flex flex-col items-center justify-center text-center text-slate-300 px-4">
                      <ImageIcon className="h-10 w-10 text-slate-500 mb-2" />
                      <p className="text-xs font-semibold">Unable to render preview directly.</p>
                      <a
                        href={activePhoto}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-indigo-400 hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open photo URL in new tab
                      </a>
                    </div>
                  ) : (
                    <img
                      src={activePhoto}
                      alt={`Order ${order.id} garment photo ${safeIndex + 1}`}
                      onClick={handleZoomToggle}
                      onError={() =>
                        setBrokenUrls((prev) => ({ ...prev, [activePhoto]: true }))
                      }
                      style={{
                        transform: `scale(${zoomScale}) rotate(${rotationDeg}deg)`,
                      }}
                      className="max-h-full max-w-full rounded-lg object-contain transition-transform duration-200 cursor-zoom-in select-none"
                    />
                  )}

                  {photos.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrev}
                        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/80 p-2 text-white hover:bg-slate-800 border border-slate-700 shadow-lg cursor-pointer transition-colors"
                        aria-label="Previous photo"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/80 p-2 text-white hover:bg-slate-800 border border-slate-700 shadow-lg cursor-pointer transition-colors"
                        aria-label="Next photo"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Right Thumbnail Grid Sidebar */}
              <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      All Uploaded Photos ({photos.length})
                    </h4>
                    <span className="text-[10px] text-slate-400">Use &larr; &rarr; keys</span>
                  </div>

                  {categoryPhotoTabs.length > 0 && (
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategoryFilter('ALL');
                          setSelectedIndex(0);
                        }}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold cursor-pointer transition-colors ${
                          selectedCategoryFilter === 'ALL'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        All ({categorizedPhotos.length})
                      </button>
                      {categoryPhotoTabs.map((tab) => (
                        <button
                          key={tab.code}
                          type="button"
                          onClick={() => {
                            setSelectedCategoryFilter(tab.code);
                            setSelectedIndex(0);
                          }}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold cursor-pointer transition-colors ${
                            selectedCategoryFilter === tab.code
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {tab.name} ({tab.count})
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-0.5">
                    {visibleEntries.map((entry, idx) => {
                      const url = entry.url;
                      const isActive = idx === safeIndex;
                      return (
                        <button
                          key={`${url}-${idx}`}
                          type="button"
                          onClick={() => selectPhoto(idx)}
                          className={`group relative aspect-square overflow-hidden rounded-xl border-2 bg-white transition-all cursor-pointer ${
                            isActive
                              ? 'border-indigo-600 ring-2 ring-indigo-200 shadow-sm'
                              : 'border-slate-200 hover:border-indigo-300'
                          }`}
                        >
                          <img
                            src={url}
                            alt={`Thumbnail ${idx + 1}`}
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-150"
                          />
                          <span
                            className={`absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                              isActive
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-900/75 text-white'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          {entry.categoryCode !== 'general' && (
                            <span className="absolute bottom-1 left-1 right-1 truncate rounded bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-bold text-white">
                              {entry.categoryName}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {order.notes && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-600">
                    <span className="font-bold text-slate-800 block text-[11px] mb-0.5">
                      Order / Rider Note:
                    </span>
                    {order.notes}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          {onOpenTrackFlow && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs font-semibold"
              onClick={() => {
                onClose();
                onOpenTrackFlow(order);
              }}
            >
              <Activity className="mr-1.5 h-3.5 w-3.5 text-blue-600" />
              Track 2-Leg Flow
            </Button>
          )}
          {onOpenManage && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs font-semibold"
              onClick={() => {
                onClose();
                onOpenManage(order);
              }}
            >
              <Edit3 className="mr-1.5 h-3.5 w-3.5 text-slate-600" />
              Manage Order
            </Button>
          )}
          <Button type="button" size="sm" onClick={onClose} className="text-xs font-bold px-4">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
