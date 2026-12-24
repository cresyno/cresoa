'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../../lib/supabaseClient';
import {
  ArrowLeft, Settings, Tag, Plus, X, Trash2, CheckCircle2, Loader2, Edit2
} from 'lucide-react';

const CATEGORY_COLORS = [
  'bg-blue-100 text-blue-600',
  'bg-yellow-100 text-yellow-600',
  'bg-orange-100 text-orange-600',
  'bg-red-100 text-red-600',
  'bg-green-100 text-green-600',
  'bg-purple-100 text-purple-600',
  'bg-pink-100 text-pink-600',
  'bg-cyan-100 text-cyan-600',
];

export default function InventorySettingsPage() {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;

  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState(null);
  const [settings, setSettings] = useState({ default_threshold: 20, units: [] });
  const [categories, setCategories] = useState([]);

  const [threshold, setThreshold] = useState(20);
  const [savingThreshold, setSavingThreshold] = useState(false);

  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState(null);
  const [editCategoryName, setEditCategoryName] = useState('');

  const [showAddUnit, setShowAddUnit] = useState(false);
  const [newUnitName, setNewUnitName] = useState('');

  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      const { data: biz } = await supabase
        .from('businesses').select('id')
        .eq('owner_id', session.user.id).single();
      if (!biz) return;
      setBusinessId(biz.id);
      await Promise.all([fetchSettings(biz.id), fetchCategories(biz.id)]);
      setLoading(false);
    };
    init();
  }, [router]);

  const fetchSettings = async (bizId) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const res = await fetch(`/api/inventory-settings?business_id=${bizId}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const result = await res.json();
    if (result.success) {
      setSettings(result.settings);
      setThreshold(result.settings.default_threshold || 20);
    }
  };

  const fetchCategories = async (bizId) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const res = await fetch(`/api/inventory-categories?business_id=${bizId}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const result = await res.json();
    if (result.success) setCategories(result.categories || []);
  };

  const saveThreshold = async () => {
    if (!businessId || savingThreshold) return;
    setSavingThreshold(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/inventory-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ business_id: businessId, default_threshold: threshold }),
      });
      if (!res.ok) throw new Error('Failed');
      showToast('Threshold saved');
      await fetchSettings(businessId);
    } catch {
      showToast('Failed to save threshold');
    } finally {
      setSavingThreshold(false);
    }
  };

  const addCategory = async () => {
    if (!newCategoryName.trim() || !businessId) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/inventory-categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ business_id: businessId, name: newCategoryName.trim() }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed');
      await fetchCategories(businessId);
      setNewCategoryName('');
      setShowAddCategory(false);
      showToast('Category added');
    } catch (err) {
      showToast(err.message || 'Failed');
    }
  };

  const updateCategory = async () => {
    if (!editCategoryName.trim() || !editingCategory) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/inventory-categories/${editingCategory.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ name: editCategoryName.trim() }),
      });
      if (!res.ok) throw new Error('Failed');
      await fetchCategories(businessId);
      setEditingCategory(null);
      setEditCategoryName('');
      showToast('Category updated');
    } catch {
      showToast('Failed to update category');
    }
  };

  const deleteCategory = async (cat) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/inventory-categories/${cat.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) throw new Error('Failed');
      await fetchCategories(businessId);
      setEditingCategory(null);
      showToast('Category deleted');
    } catch {
      showToast('Failed to delete category');
    }
  };

  const saveUnits = async (newUnits) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/inventory-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ business_id: businessId, units: newUnits }),
      });
      if (!res.ok) throw new Error('Failed');
      setSettings(prev => ({ ...prev, units: newUnits }));
    } catch {
      showToast('Failed to save units');
    }
  };

  const addUnit = async () => {
    if (!newUnitName.trim()) return;
    const newUnits = [...settings.units, newUnitName.trim()];
    await saveUnits(newUnits);
    setNewUnitName('');
    setShowAddUnit(false);
    showToast('Unit added');
  };

  const removeUnit = async (unit) => {
    const newUnits = settings.units.filter(u => u !== unit);
    await saveUnits(newUnits);
    showToast('Unit removed');
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">

      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.push(`/dashboard/${sector}/inventory`)}
          className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100"
        >
          <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
        </button>
        <h1 className="text-[22px] font-extrabold text-[#081B3D]">Inventory Settings</h1>
      </div>

      {/* Default Threshold */}
      <div className="bg-white rounded-[20px] p-4 shadow-sm border border-gray-100 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
            <Settings className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-extrabold text-[#081B3D] text-[14px] leading-tight">Default Low-Stock Threshold</h3>
            <p className="text-gray-500 text-[11px] font-medium mt-0.5">Set default for new items</p>
          </div>
          <input
            type="number"
            value={threshold}
            onChange={e => setThreshold(Number(e.target.value) || 0)}
            onBlur={saveThreshold}
            min={0}
            className="w-16 px-2 py-2 rounded-xl bg-gray-50 border border-transparent text-[#081B3D] font-extrabold text-center focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="mb-5">
        <h2 className="text-[17px] font-extrabold text-[#081B3D] mb-3">Categories</h2>
        <div className="flex flex-col gap-2">
          {categories.length === 0 ? (
            <div className="text-center py-6 bg-white rounded-2xl border border-dashed border-gray-200">
              <p className="text-gray-500 text-sm font-medium">No categories yet</p>
            </div>
          ) : (
            categories.map((cat, idx) => (
              <button
                key={cat.id}
                onClick={() => { setEditingCategory(cat); setEditCategoryName(cat.name); }}
                className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100 flex items-center gap-3 active:scale-[0.98] transition-transform"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}`}>
                  <Tag className="w-4 h-4" />
                </div>
                <span className="flex-1 text-left font-bold text-[#081B3D] text-[14px]">{cat.name}</span>
                <Edit2 className="w-4 h-4 text-gray-300" />
              </button>
            ))
          )}
          <button
            onClick={() => setShowAddCategory(true)}
            className="bg-blue-50 text-blue-700 font-bold text-[13px] py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} /> Add Category
          </button>
        </div>
      </div>

      {/* Units */}
      <div className="mb-5">
        <h2 className="text-[17px] font-extrabold text-[#081B3D] mb-3">Units (Suggested List)</h2>
        <div className="flex flex-wrap gap-2">
          {settings.units.map(u => (
            <div
              key={u}
              className="bg-white border border-gray-200 rounded-full px-3 py-2 flex items-center gap-2 text-[13px] font-bold text-[#081B3D]"
            >
              {u}
              <button onClick={() => removeUnit(u)} className="text-gray-400 hover:text-red-500">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={() => setShowAddUnit(true)}
          className="mt-3 w-full bg-blue-50 text-blue-700 font-bold text-[13px] py-3 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} /> Add Unit
        </button>
      </div>

      {/* Add Category modal */}
      {showAddCategory && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Add Category</h2>
              <button onClick={() => setShowAddCategory(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            <input
              type="text"
              value={newCategoryName}
              onChange={e => setNewCategoryName(e.target.value)}
              placeholder="e.g., Fabric"
              className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all mb-4"
            />
            <button
              onClick={addCategory}
              disabled={!newCategoryName.trim()}
              className="w-full bg-[#081B3D] text-white font-bold py-4 rounded-full disabled:opacity-40"
            >
              Save Category
            </button>
          </div>
        </div>
      )}

      {/* Edit Category modal */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Edit Category</h2>
              <button onClick={() => setEditingCategory(null)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            <input
              type="text"
              value={editCategoryName}
              onChange={e => setEditCategoryName(e.target.value)}
              className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all mb-4"
            />
            <div className="flex gap-2">
              <button
                onClick={() => deleteCategory(editingCategory)}
                className="bg-red-50 text-red-500 font-bold py-4 px-4 rounded-full"
              >
                <Trash2 className="w-5 h-5" />
              </button>
              <button
                onClick={updateCategory}
                disabled={!editCategoryName.trim()}
                className="flex-1 bg-[#081B3D] text-white font-bold py-4 rounded-full disabled:opacity-40"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Unit modal */}
      {showAddUnit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Add Unit</h2>
              <button onClick={() => setShowAddUnit(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            <input
              type="text"
              value={newUnitName}
              onChange={e => setNewUnitName(e.target.value)}
              placeholder="e.g., Pieces"
              className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all mb-4"
            />
            <button
              onClick={addUnit}
              disabled={!newUnitName.trim()}
              className="w-full bg-[#081B3D] text-white font-bold py-4 rounded-full disabled:opacity-40"
            >
              Save Unit
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-[#081B3D] text-white px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-400" /> {toast}
        </div>
      )}
    </div>
  );
}
