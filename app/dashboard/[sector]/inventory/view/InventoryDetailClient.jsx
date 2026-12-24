'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../../lib/supabaseClient';
import {
  ArrowLeft, MoreVertical, Edit2, Trash2, Package, ArrowUp, ArrowDown,
  ChevronDown, X, Loader2, AlertCircle, CheckCircle2, RefreshCw, Minus, Plus, Tag
} from 'lucide-react';

const REASONS = [
  'Restock from supplier',
  'Used in order',
  'Damaged / lost',
  'Correction',
  'Return / reversal',
  'Stock check adjustment',
];

export default function ItemDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const sector = params.sector;
  const itemId = searchParams.get('id');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [item, setItem] = useState(null);
  const [recentMovements, setRecentMovements] = useState([]);
  const [allMovements, setAllMovements] = useState([]);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movementsPage, setMovementsPage] = useState(1);
  const [hasMoreMovements, setHasMoreMovements] = useState(false);
  const [activeTab, setActiveTab] = useState('info');

  const [showMenu, setShowMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustType, setAdjustType] = useState('in');
  const [adjustQty, setAdjustQty] = useState(1);
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [showReasonPicker, setShowReasonPicker] = useState(false);

  const [toast, setToast] = useState('');
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const loadItem = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      const res = await fetch(`/api/inventory/${itemId}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to load');
      setItem(result.item);
      setRecentMovements(result.recentMovements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [itemId, router]);

  useEffect(() => { loadItem(); }, [loadItem]);

  useEffect(() => {
    if (activeTab !== 'movements') return;
    fetchAllMovements(1);
  }, [activeTab]);

  const fetchAllMovements = async (pageNum = 1) => {
    try {
      if (pageNum === 1) setMovementsLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(`/api/inventory/${itemId}/movements?page=${pageNum}&limit=20`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const result = await res.json();
      if (result.success) {
        setHasMoreMovements(result.hasMore);
        if (pageNum === 1) setAllMovements(result.movements || []);
        else setAllMovements(prev => [...prev, ...(result.movements || [])]);
        setMovementsPage(pageNum);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setMovementsLoading(false);
    }
  };

  const handleAdjust = async () => {
    if (!adjustReason) return showToast('Select a reason');
    if (adjustQty <= 0) return showToast('Quantity must be positive');
    setAdjusting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/inventory/${itemId}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          movement_type: adjustType,
          quantity: adjustQty,
          reason: adjustReason,
          notes: adjustNotes.trim() || null,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed');
      await loadItem();
      setShowAdjustModal(false);
      setAdjustQty(1);
      setAdjustReason('');
      setAdjustNotes('');
      setAdjustType('in');
      if (activeTab === 'movements') fetchAllMovements(1);
      showToast('Stock adjusted');
    } catch (err) {
      showToast(err.message || 'Adjustment failed');
    } finally {
      setAdjusting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/inventory/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) throw new Error('Failed');
      router.replace(`/dashboard/${sector}/inventory`);
    } catch (err) {
      showToast('Delete failed');
      setDeleting(false);
    }
  };

  const formatNaira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');
  const formatDateTime = (d) => !d ? '' : new Date(d).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading item...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-extrabold text-[#081B3D] mb-2">Item not found</h2>
        <p className="text-gray-500 mb-6">{error}</p>
        <button onClick={() => router.back()} className="bg-[#081B3D] text-white px-8 py-3 rounded-full font-bold">
          Go Back
        </button>
      </div>
    );
  }

  const qty = Number(item.quantity_on_hand || 0);
  const threshold = Number(item.reorder_level ?? 20);
  const status = qty <= 0 ? { label: 'Out of Stock', color: 'bg-red-100 text-red-700', dot: 'bg-red-500' }
    : qty <= threshold ? { label: 'Low Stock', color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' }
    : { label: 'Healthy', color: 'bg-green-100 text-green-700', dot: 'bg-green-500' };

  const adjustResultQty = adjustType === 'in' ? qty + adjustQty
    : adjustType === 'out' ? Math.max(0, qty - adjustQty)
    : adjustQty;

  return (
    <div className="px-5 pt-2 pb-32 max-w-lg mx-auto font-sans min-h-full">

      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push(`/dashboard/${sector}/inventory`)}
            className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100"
          >
            <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
          </button>
          <h1 className="text-[22px] font-extrabold text-[#081B3D]">Item Details</h1>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100"
          >
            <MoreVertical className="w-5 h-5 text-[#081B3D]" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-12 w-44 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 p-2">
              <button
                onClick={() => { setShowMenu(false); router.push(`/dashboard/${sector}/inventory/edit?id=${itemId}`); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-[#081B3D] hover:bg-gray-50 rounded-xl"
              >
                <Edit2 className="w-4 h-4" /> Edit
              </button>
              <button
                onClick={() => { setShowMenu(false); setShowDeleteModal(true); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50 rounded-xl"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hero card */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-5">
        <div className="flex gap-4 items-start mb-4">
          <div className="w-20 h-20 rounded-2xl bg-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {item.image_url ? (
              <img src={item.image_url} alt={item.item_name} className="w-full h-full object-cover" />
            ) : (
              <Package className="w-8 h-8 text-gray-400" strokeWidth={1.5} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-[18px] font-extrabold text-[#081B3D] leading-tight mb-1.5">{item.item_name}</h2>
            <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-extrabold ${status.color}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </div>
            <p className="text-gray-500 text-xs font-semibold mt-2">
              {item.category}{item.supplier ? ` • ${item.supplier}` : ''}
            </p>
          </div>
        </div>

        <div className="bg-blue-50 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-extrabold text-blue-700 uppercase tracking-wider mb-1">On Hand</p>
            <p className="text-[28px] font-extrabold text-[#081B3D] leading-none">
              {qty.toLocaleString()} <span className="text-[16px]">{item.unit}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-extrabold text-blue-700 uppercase tracking-wider mb-1">Threshold</p>
            <p className="text-[18px] font-extrabold text-[#081B3D]">{threshold}</p>
          </div>
        </div>

        <button
          onClick={() => setShowAdjustModal(true)}
          className="mt-3 w-full bg-[#081B3D] text-white font-bold text-sm py-3.5 rounded-full flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
        >
          <RefreshCw className="w-4 h-4" /> Record Stock Adjustment
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setActiveTab('info')}
          className={`flex-1 py-2.5 rounded-full text-[13px] font-bold transition-all ${
            activeTab === 'info' ? 'bg-[#081B3D] text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200'
          }`}
        >
          Info
        </button>
        <button
          onClick={() => setActiveTab('movements')}
          className={`flex-1 py-2.5 rounded-full text-[13px] font-bold transition-all ${
            activeTab === 'movements' ? 'bg-[#081B3D] text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200'
          }`}
        >
          Movements
        </button>
      </div>

      {/* Info tab */}
      {activeTab === 'info' && (
        <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100">
          <h3 className="text-[15px] font-extrabold text-[#081B3D] mb-4">Details</h3>
          <div className="flex flex-col gap-3">
            <InfoRow icon={<Package className="w-4 h-4" />} label="Type" value={item.item_type === 'product' ? 'Product' : 'Material'} />
            <InfoRow icon={<Tag className="w-4 h-4" />} label="Category" value={item.category || '—'} />
            {item.sku && <InfoRow label="SKU" value={item.sku} />}
            <InfoRow label="Unit" value={item.unit || '—'} />
            <InfoRow label="Cost Price" value={formatNaira(item.unit_cost) + '/' + (item.unit || '')} />
            {item.selling_price && <InfoRow label="Selling Price" value={formatNaira(item.selling_price) + '/' + (item.unit || '')} />}
            <InfoRow label="Low Stock Threshold" value={threshold.toString()} />
            {item.supplier && <InfoRow label="Supplier" value={item.supplier} />}
            {item.notes && (
              <div className="pt-2 border-t border-gray-50">
                <p className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-1">Notes</p>
                <p className="text-[#081B3D] font-semibold text-sm whitespace-pre-wrap">{item.notes}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Movements tab */}
      {activeTab === 'movements' && (
        <div className="flex flex-col gap-2">
          {movementsLoading && allMovements.length === 0 ? (
            <div className="text-center py-8">
              <Loader2 className="w-6 h-6 text-[#081B3D] animate-spin mx-auto" />
            </div>
          ) : allMovements.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-3xl border border-dashed border-gray-200">
              <RefreshCw className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500 text-sm font-medium">No stock movements yet</p>
            </div>
          ) : (
            <>
              {allMovements.map(m => (
                <div key={m.id} className="bg-white rounded-2xl p-3.5 shadow-sm border border-gray-100 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    m.quantity_change > 0 ? 'bg-green-50' : m.quantity_change < 0 ? 'bg-red-50' : 'bg-gray-100'
                  }`}>
                    {m.quantity_change > 0 ? (
                      <ArrowUp className="w-5 h-5 text-green-600" />
                    ) : m.quantity_change < 0 ? (
                      <ArrowDown className="w-5 h-5 text-red-600" />
                    ) : (
                      <RefreshCw className="w-4 h-4 text-gray-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-extrabold text-[#081B3D] text-[14px]">
                      {m.movement_type === 'in' ? 'Stock In' : m.movement_type === 'out' ? 'Stock Out' : 'Adjustment'}{' '}
                      <span className={m.quantity_change >= 0 ? 'text-green-600' : 'text-red-500'}>
                        {m.quantity_change > 0 ? '+' : ''}{m.quantity_change}
                      </span>
                    </p>
                    <p className="text-gray-500 text-[11px] font-medium mt-0.5 line-clamp-1">{m.reason}</p>
                    <p className="text-gray-400 text-[10px] font-bold mt-1">{formatDateTime(m.created_at)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-[10px] font-bold text-gray-400">→</p>
                    <p className="font-extrabold text-[#081B3D] text-[14px]">{Number(m.quantity_after).toLocaleString()}</p>
                  </div>
                </div>
              ))}
              {hasMoreMovements && (
                <button
                  onClick={() => fetchAllMovements(movementsPage + 1)}
                  className="mt-2 w-full bg-white border border-gray-200 text-[#081B3D] font-bold text-sm py-3 rounded-2xl"
                >
                  Load More
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Delete confirmation modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-lg font-extrabold text-[#081B3D] mb-2">Delete Item?</h3>
            <p className="text-gray-500 text-sm mb-6">
              Are you sure you want to delete <strong className="text-[#081B3D]">{item.item_name}</strong>? This will also remove its movement history. This action cannot be undone.
            </p>
            <div className="flex gap-3 w-full">
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="flex-1 bg-gray-100 text-[#081B3D] font-bold py-3 rounded-full"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-red-500 text-white font-bold py-3 rounded-full flex items-center justify-center gap-2"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Adjustment modal */}
      {showAdjustModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto">

            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Stock Adjustment</h2>
              <button
                onClick={() => setShowAdjustModal(false)}
                disabled={adjusting}
                className="p-2 bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-blue-50 rounded-2xl p-3 mb-4">
              <p className="text-[11px] font-extrabold text-blue-700 uppercase tracking-wider mb-1">Current Stock</p>
              <p className="font-extrabold text-[#081B3D] text-lg">
                {qty.toLocaleString()} {item.unit}
              </p>
            </div>

            {/* Adjustment type */}
            <p className="text-sm font-bold text-[#081B3D] mb-2">Adjustment Type</p>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { key: 'in', label: 'Stock In' },
                { key: 'out', label: 'Stock Out' },
                { key: 'adjustment', label: 'Set to' },
              ].map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setAdjustType(opt.key)}
                  className={`py-3 rounded-xl font-bold text-[13px] ${
                    adjustType === opt.key ? 'bg-[#081B3D] text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Quantity */}
<p className="text-sm font-bold text-[#081B3D] mb-2">Quantity</p>
            <div className="flex items-center gap-2 mb-2">
              <button
                onClick={() => setAdjustQty(Math.max(0, adjustQty - 1))}
                className="w-12 h-14 rounded-2xl bg-gray-50 flex items-center justify-center"
              >
                <Minus className="w-5 h-5 text-[#081B3D]" />
              </button>
              <input
                type="number"
                value={adjustQty}
                onChange={e => setAdjustQty(Math.max(0, Number(e.target.value) || 0))}
                className="flex-1 text-center px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-extrabold text-lg focus:outline-none focus:bg-white focus:border-[#081B3D]"
              />
              <button
                onClick={() => setAdjustQty(adjustQty + 1)}
                className="w-12 h-14 rounded-2xl bg-gray-50 flex items-center justify-center"
              >
                <Plus className="w-5 h-5 text-[#081B3D]" />
              </button>
            </div>
            <p className="text-[12px] font-bold text-green-600 mb-4">
              New stock will be: {adjustResultQty.toLocaleString()} {item.unit}
            </p>

            {/* Reason */}
            <p className="text-sm font-bold text-[#081B3D] mb-2">Reason <span className="text-red-500">*</span></p>
            <button
              onClick={() => setShowReasonPicker(true)}
              className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent flex items-center justify-between mb-4"
            >
              <span className={`font-semibold ${adjustReason ? 'text-[#081B3D]' : 'text-gray-400'}`}>
                {adjustReason || 'Select a reason'}
              </span>
              <ChevronDown className="w-5 h-5 text-gray-400" />
            </button>

            {/* Notes */}
            <p className="text-sm font-bold text-[#081B3D] mb-2">Notes <span className="text-gray-400 font-normal">(Optional)</span></p>
            <textarea
              value={adjustNotes}
              onChange={e => setAdjustNotes(e.target.value)}
              rows={2}
              placeholder="Add any additional notes..."
              className="w-full px-4 py-3 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] resize-none mb-4"
            />

            <button
              onClick={handleAdjust}
              disabled={adjusting}
              className="w-full bg-[#081B3D] text-white font-bold py-4 rounded-full flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {adjusting ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <><CheckCircle2 className="w-5 h-5" /> Confirm Adjustment</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Reason picker modal */}
      {showReasonPicker && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl shadow-2xl p-4 max-h-[70vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 px-2">
              <h3 className="text-lg font-extrabold text-[#081B3D]">Select Reason</h3>
              <button onClick={() => setShowReasonPicker(false)} className="p-2 bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            {REASONS.map(r => (
              <button
                key={r}
                onClick={() => { setAdjustReason(r); setShowReasonPicker(false); }}
                className={`w-full text-left px-4 py-3 rounded-xl font-bold text-[14px] mb-1 ${
                  adjustReason === r ? 'bg-blue-50 text-[#081B3D]' : 'text-gray-600'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-[#081B3D] text-white px-6 py-3 rounded-full shadow-xl font-bold text-sm z-[70] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-400" /> {toast}
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="flex items-center gap-2 text-gray-500 text-[13px] font-semibold">
        {icon}
        {label}
      </span>
      <span className="text-[#081B3D] font-bold text-[14px] text-right ml-3 truncate">{value}</span>
    </div>
  );
}
