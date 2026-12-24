'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import {
  ArrowLeft, ChevronDown, RefreshCw, Loader2, Upload, X, CheckCircle2, AlertCircle, Tag, Minus, Plus
} from 'lucide-react';

export default function ItemForm({ mode = 'create', itemId = null }) {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [businessId, setBusinessId] = useState(null);
  const [defaultThreshold, setDefaultThreshold] = useState(20);

  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [form, setForm] = useState({
    item_name: '',
    item_type: sector.toLowerCase().includes('retail') ? 'product' : 'material',
    category: '',
    sku: '',
    unit: '',
    quantity_on_hand: 0,
    unit_cost: '',
    selling_price: '',
    reorder_level: '',
    supplier: '',
    notes: '',
    image_url: '',
  });

  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [toast, setToast] = useState('');
  const [alert, setAlert] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };
  const showAlert = (title, message) => setAlert({ title, message });

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');

      const { data: biz } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
      if (!biz) return;
      setBusinessId(biz.id);

      await Promise.all([
        fetchCategories(biz.id, session),
        fetchSettings(biz.id, session),
        fetchSuppliers(biz.id, session),
        mode === 'edit' && itemId ? fetchItem(itemId, session) : Promise.resolve(),
      ]);

      setLoading(false);
    };
    init();
  }, [router, mode, itemId]);

  const fetchCategories = async (bizId, session) => {
    const res = await fetch(`/api/inventory-categories?business_id=${bizId}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const result = await res.json();
    if (result.success) setCategories(result.categories || []);
  };

  const fetchSettings = async (bizId, session) => {
    const res = await fetch(`/api/inventory-settings?business_id=${bizId}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const result = await res.json();
    if (result.success) {
      setUnits(result.settings.units || []);
      const th = result.settings.default_threshold ?? 20;
      setDefaultThreshold(th);
      setForm(prev => ({ ...prev, reorder_level: prev.reorder_level === '' ? th : prev.reorder_level }));
    }
  };

  const fetchSuppliers = async (bizId, session) => {
    const res = await fetch(`/api/inventory?business_id=${bizId}&limit=100`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const result = await res.json();
    if (result.success) {
      const unique = [...new Set((result.items || []).map(i => i.supplier).filter(Boolean))];
      setSuppliers(unique);
    }
  };

  const fetchItem = async (id, session) => {
    const res = await fetch(`/api/inventory/${id}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const result = await res.json();
    if (result.success) {
      setForm({
        item_name: result.item.item_name || '',
        item_type: result.item.item_type || 'material',
        category: result.item.category || '',
        sku: result.item.sku || '',
        unit: result.item.unit || '',
        quantity_on_hand: Number(result.item.quantity_on_hand || 0),
        unit_cost: result.item.unit_cost ?? '',
        selling_price: result.item.selling_price ?? '',
        reorder_level: result.item.reorder_level ?? '',
        supplier: result.item.supplier || '',
        notes: result.item.notes || '',
        image_url: result.item.image_url || '',
      });
    } else {
      showAlert('Error', result.error || 'Could not load item');
    }
  };

  const updateField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const autoGenerateSku = () => {
    const prefix = form.item_type === 'product' ? 'PRD' : 'MAT';
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    updateField('sku', `${prefix}-${rand}`);
  };

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return showAlert('File too large', 'Image must be under 3MB');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const ext = file.name.split('.').pop();
      const path = `${businessId}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('inventory-images').upload(path, file, { upsert: false });
      if (upErr) throw upErr;
      const { data: { publicUrl } } = supabase.storage.from('inventory-images').getPublicUrl(path);
      updateField('image_url', publicUrl);
      showToast('Image uploaded');
    } catch (err) {
      showAlert('Upload failed', err.message || 'Could not upload image');
    }
  };

  const handleSubmit = async () => {
    if (!form.item_name.trim()) return showAlert('Missing field', 'Item name is required');
    if (!form.category) return showAlert('Missing field', 'Please select a category');
    if (!form.unit) return showAlert('Missing field', 'Please select a unit');
    if (form.unit_cost === '' || Number(form.unit_cost) < 0) return showAlert('Missing field', 'Cost price is required');

    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const payload = {
        item_name: form.item_name.trim(),
        item_type: form.item_type,
        category: form.category,
        sku: form.sku.trim() || null,
        unit: form.unit,
        unit_cost: Number(form.unit_cost) || 0,
        selling_price: form.selling_price !== '' ? Number(form.selling_price) : null,
        reorder_level: form.reorder_level !== '' ? Number(form.reorder_level) : null,
        supplier: form.supplier.trim() || null,
        notes: form.notes.trim() || null,
        image_url: form.image_url || null,
      };

      if (mode === 'create') {
        payload.business_id = businessId;
        payload.quantity_on_hand = Number(form.quantity_on_hand) || 0;
        const res = await fetch('/api/inventory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify(payload),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || 'Failed to create item');
        showToast('Item created');
        router.replace(`/dashboard/${sector}/inventory/view?id=${result.item.id}`);
      } else {
        const res = await fetch(`/api/inventory/${itemId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify(payload),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || 'Failed to update item');
        showToast('Item updated');
        router.replace(`/dashboard/${sector}/inventory/view?id=${itemId}`);
      }
    } catch (err) {
      showAlert('Error', err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading...</p>
      </div>
    );
  }

  const isRetail = sector.toLowerCase().includes('retail');

  return (
    <div className="px-5 pt-2 pb-32 max-w-lg mx-auto font-sans min-h-full">

      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100"
        >
          <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
        </button>
        <h1 className="text-[22px] font-extrabold text-[#081B3D]">
          {mode === 'create' ? 'Add Item' : 'Edit Item'}
        </h1>
      </div>

      {/* Image upload */}
      <div className="flex justify-center mb-5">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="relative w-24 h-24 rounded-2xl bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden active:scale-95 transition-transform"
        >
          {form.image_url ? (
            <>
              <img src={form.image_url} alt="Item" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100">
                <Upload className="w-6 h-6 text-white" />
              </div>
            </>
          ) : (
            <Upload className="w-6 h-6 text-gray-400" />
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImagePick}
        />
      </div>

      {/* Item Name */}
      <div className="mb-4">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">Item Name <span className="text-red-500">*</span></label>
        <input
          type="text"
          value={form.item_name}
          onChange={e => updateField('item_name', e.target.value)}
          placeholder={isRetail ? 'e.g., Blue T-Shirt' : 'e.g., Plain Ankara Fabric'}
          className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
        />
      </div>

      {/* Item Type Toggle */}
      <div className="mb-4">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">Item Type <span className="text-red-500">*</span></label>
        <div className="flex gap-2 bg-gray-100 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => updateField('item_type', 'material')}
            className={`flex-1 py-3 rounded-xl font-bold text-[13px] transition-all ${
              form.item_type === 'material' ? 'bg-[#081B3D] text-white shadow-md' : 'text-gray-600'
            }`}
          >
            Material
          </button>
          <button
            type="button"
            onClick={() => updateField('item_type', 'product')}
            className={`flex-1 py-3 rounded-xl font-bold text-[13px] transition-all ${
              form.item_type === 'product' ? 'bg-[#081B3D] text-white shadow-md' : 'text-gray-600'
            }`}
          >
            Product
          </button>
        </div>
      </div>

      {/* Category */}
      <div className="mb-4">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">Category <span className="text-red-500">*</span></label>
        {categories.length === 0 ? (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3 text-sm">
            <p className="text-orange-700 font-semibold mb-2">No categories yet</p>
            <button
              type="button"
              onClick={() => router.push(`/dashboard/${sector}/inventory/settings`)}
              className="text-[#081B3D] font-bold underline"
            >
              Add categories in Settings →
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowCategoryPicker(true)}
            className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent flex items-center justify-between text-left focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
          >
            <span className={`font-semibold ${form.category ? 'text-[#081B3D]' : 'text-gray-400'}`}>
              {form.category || 'Select category'}
            </span>
            <ChevronDown className="w-5 h-5 text-gray-400" />
          </button>
        )}
      </div>

      {/* SKU */}
      <div className="mb-4">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">SKU <span className="text-gray-400 font-normal">(Optional)</span></label>
        <div className="flex gap-2">
          <input
            type="text"
            value={form.sku}
            onChange={e => updateField('sku', e.target.value)}
            placeholder="Auto-generated if empty"
            className="flex-1 px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
          />
          <button
            type="button"
            onClick={autoGenerateSku}
            className="px-4 py-4 rounded-2xl bg-blue-50 text-blue-700 font-bold text-[12px] flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <RefreshCw className="w-4 h-4" />
            Auto
          </button>
        </div>
      </div>

      {/* Unit */}
      <div className="mb-4">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">Unit <span className="text-red-500">*</span></label>
        <button
          type="button"
          onClick={() => setShowUnitPicker(true)}
          className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent flex items-center justify-between text-left focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
        >
          <span className={`font-semibold ${form.unit ? 'text-[#081B3D]' : 'text-gray-400'}`}>
            {form.unit || 'Select unit'}
          </span>
          <ChevronDown className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      {/* Quantity */}
      <div className="mb-4">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">
          Quantity on Hand <span className="text-red-500">*</span>
        </label>
        {mode === 'edit' ? (
          <div className="flex items-center gap-3">
            <div className="flex-1 px-4 py-4 rounded-2xl bg-gray-100 text-[#081B3D] font-extrabold text-lg">
              {form.quantity_on_hand} {form.unit}
            </div>
            <button
              type="button"
              onClick={() => router.push(`/dashboard/${sector}/inventory/view?id=${itemId}`)}
              className="px-4 py-4 rounded-2xl bg-blue-50 text-blue-700 font-bold text-[12px] active:scale-95 transition-transform"
            >
              Adjust
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateField('quantity_on_hand', Math.max(0, Number(form.quantity_on_hand) - 1))}
              className="w-12 h-14 rounded-2xl bg-gray-50 flex items-center justify-center active:scale-95 transition-transform"
            >
              <Minus className="w-5 h-5 text-[#081B3D]" />
            </button>
            <input
              type="number"
              value={form.quantity_on_hand}
              onChange={e => updateField('quantity_on_hand', Math.max(0, Number(e.target.value) || 0))}
              className="flex-1 text-center px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-extrabold text-lg focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
            />
            <button
              type="button"
              onClick={() => updateField('quantity_on_hand', Number(form.quantity_on_hand) + 1)}
              className="w-12 h-14 rounded-2xl bg-gray-50 flex items-center justify-center active:scale-95 transition-transform"
            >
              <Plus className="w-5 h-5 text-[#081B3D]" />
            </button>
          </div>
        )}
        {mode === 'edit' && (
          <p className="text-[11px] text-gray-500 font-medium mt-2">
            Quantity is read-only — use "Adjust" to change stock
          </p>
        )}
      </div>

      {/* Prices */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-sm font-bold text-[#081B3D] mb-2">Cost Price <span className="text-red-500">*</span></label>
          <input
            type="number"
            value={form.unit_cost}
            onChange={e => updateField('unit_cost', e.target.value)}
            placeholder="0"
            className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-[#081B3D] mb-2">Selling Price</label>
          <input
            type="number"
            value={form.selling_price}
            onChange={e => updateField('selling_price', e.target.value)}
            placeholder="Optional"
            className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
          />
        </div>
      </div>

      {/* Threshold */}
      <div className="mb-4">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">Low Stock Threshold <span className="text-red-500">*</span></label>
        <input
          type="number"
          value={form.reorder_level}
          onChange={e => updateField('reorder_level', e.target.value)}
          placeholder={`Default ${defaultThreshold}`}
          className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
        />
        <p className="text-[11px] text-gray-500 font-medium mt-1">Default: {defaultThreshold} (change in Settings)</p>
      </div>

      {/* Supplier */}
      <div className="mb-4">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">Supplier <span className="text-gray-400 font-normal">(Optional)</span></label>
        <input
          type="text"
          value={form.supplier}
          onChange={e => updateField('supplier', e.target.value)}
          placeholder="e.g., ABC Textiles Ltd"
          list="suppliers-list"
          className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
        />
        <datalist id="suppliers-list">
          {suppliers.map(s => <option key={s} value={s} />)}
        </datalist>
      </div>

      {/* Notes */}
  <div className="mb-6">
        <label className="block text-sm font-bold text-[#081B3D] mb-2">Notes <span className="text-gray-400 font-normal">(Optional)</span></label>
        <textarea
          value={form.notes}
          onChange={e => updateField('notes', e.target.value)}
          rows={3}
          placeholder="Add any additional notes..."
          className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all resize-none"
        />
      </div>

      {/* Bottom actions */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 p-4 pb-6 z-30 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        <div className="max-w-lg mx-auto flex gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex-1 bg-gray-100 text-[#081B3D] font-bold text-[15px] py-4 rounded-full active:scale-[0.98] transition-transform"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="flex-[2] bg-[#081B3D] text-white font-bold text-[15px] py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : (mode === 'create' ? 'Save Item' : 'Save Changes')}
          </button>
        </div>
      </div>

      {/* Category picker modal */}
      {showCategoryPicker && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl shadow-2xl p-4 max-h-[70vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 px-2">
              <h3 className="text-lg font-extrabold text-[#081B3D]">Select Category</h3>
              <button onClick={() => setShowCategoryPicker(false)} className="p-2 bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            {categories.map(c => (
              <button
                key={c.id}
                onClick={() => { updateField('category', c.name); setShowCategoryPicker(false); }}
                className={`w-full text-left px-4 py-3 rounded-xl font-bold text-[14px] mb-1 ${
                  form.category === c.name ? 'bg-blue-50 text-[#081B3D]' : 'text-gray-600'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Unit picker modal */}
      {showUnitPicker && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl shadow-2xl p-4 max-h-[70vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 px-2">
              <h3 className="text-lg font-extrabold text-[#081B3D]">Select Unit</h3>
              <button onClick={() => setShowUnitPicker(false)} className="p-2 bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            {units.map(u => (
              <button
                key={u}
                onClick={() => { updateField('unit', u); setShowUnitPicker(false); }}
                className={`w-full text-left px-4 py-3 rounded-xl font-bold text-[14px] mb-1 ${
                  form.unit === u ? 'bg-blue-50 text-[#081B3D]' : 'text-gray-600'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 bg-[#081B3D] text-white px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-400" /> {toast}
        </div>
      )}

      {alert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-lg font-extrabold text-[#081B3D] mb-2">{alert.title}</h3>
            <p className="text-gray-500 text-sm mb-5">{alert.message}</p>
            <button
              onClick={() => setAlert(null)}
              className="w-full bg-[#081B3D] text-white font-bold py-3 rounded-full"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
