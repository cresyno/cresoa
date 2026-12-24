'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabaseClient';
import {
  Plus, Settings, Search, SlidersHorizontal, Package, AlertTriangle,
  XCircle, Wallet, Loader2, CheckCircle2, X, Box
} from 'lucide-react';

const UNIT_SHORT = {
  Metres: 'm', Meters: 'm', Pieces: 'pcs', Rolls: 'rolls', Boxes: 'boxes',
  Yards: 'yd', Kg: 'kg', Litres: 'L', Packs: 'pks',
};
const shortUnit = (u) => UNIT_SHORT[u] || u || 'pcs';

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recent' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'low_first', label: 'Low Stock First' },
  { value: 'value', label: 'Value High→Low' },
];

export default function InventoryPage() {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, low: 0, out: 0, value: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [businessId, setBusinessId] = useState(null);

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [sort, setSort] = useState('recent');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Read ?filter=low-stock from URL (from Dashboard "Low-stock materials" link)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const f = new URLSearchParams(window.location.search).get('filter');
    if (f === 'low-stock') setActiveTab('low');
    else if (f === 'out-of-stock') setActiveTab('out');
  }, []);

  // Init — get businessId
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      const { data: biz } = await supabase
        .from('businesses').select('id')
        .eq('owner_id', session.user.id).single();
      if (!biz) return;
      setBusinessId(biz.id);
    };
    init();
  }, [router]);

  // Debounced fetch on filter/search/tab/sort change
  useEffect(() => {
    if (!businessId) return;
    const timer = setTimeout(() => fetchItems(1), 300);
    return () => clearTimeout(timer);
  }, [search, activeTab, sort, filterCategory, filterSupplier, businessId]);

  // Fetch categories for filter modal
  useEffect(() => {
    if (!businessId) return;
    fetchCategories();
  }, [businessId]);

  // Derive suppliers from loaded items
  useEffect(() => {
    const unique = [...new Set(items.map(i => i.supplier).filter(Boolean))];
    setSuppliers(unique);
  }, [items]);

  const fetchItems = async (pageNum = 1) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const q = new URLSearchParams({
        business_id: businessId,
        page: pageNum,
        limit: 15,
        sort,
      });
      if (search) q.set('search', search);
      if (activeTab === 'low') q.set('status', 'low');
      if (activeTab === 'out') q.set('status', 'out');
      if (filterCategory) q.set('category', filterCategory);
      if (filterSupplier) q.set('supplier', filterSupplier);

      const res = await fetch(`/api/inventory?${q}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const result = await res.json();

      if (result.success) {
        setHasMore(result.hasMore);
        setStats(result.stats || { total: 0, low: 0, out: 0, value: 0 });
        if (pageNum === 1) {
          setItems(result.items || []);
        } else {
          setItems(prev => {
            const ids = new Set(prev.map(i => i.id));
            return [...prev, ...(result.items || []).filter(i => !ids.has(i.id))];
          });
        }
      }
    } catch (err) {
      console.error('Inventory fetch error:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(`/api/inventory-categories?business_id=${businessId}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const result = await res.json();
      if (result.success) setCategories(result.categories || []);
    } catch (err) {
      console.error('Categories fetch error:', err);
    }
  };

  const handleLoadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchItems(next);
  };

  const formatNaira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');
  const compactNaira = (n) => {
    const v = Number(n || 0);
    if (v >= 1000000) return '₦' + (v / 1000000).toFixed(1) + 'M';
    if (v >= 1000) return '₦' + Math.round(v / 1000) + 'K';
    return '₦' + v;
  };

  const getStatus = (item) => {
    const qty = Number(item.quantity_on_hand || 0);
    const th = Number(item.reorder_level ?? 20);
    if (qty <= 0) return { label: 'Out of Stock', color: 'bg-red-100 text-red-700', dot: 'bg-red-500' };
    if (qty <= th) return { label: 'Low Stock', color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' };
    return { label: 'Healthy', color: 'bg-green-100 text-green-700', dot: 'bg-green-500' };
  };

  if (loading && items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading inventory...</p>
      </div>
    );
  }

  const hasFilters = search || activeTab !== 'all' || filterCategory || filterSupplier;
  const activeFilterCount = (filterCategory ? 1 : 0) + (filterSupplier ? 1 : 0);

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">

      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-[32px] font-extrabold text-[#081B3D] tracking-tight leading-none">Inventory</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push(`/dashboard/${sector}/inventory/settings`)}
            className="w-11 h-11 bg-white border border-gray-200 rounded-full flex items-center justify-center shadow-sm active:scale-95 transition-transform"
          >
            <Settings className="w-5 h-5 text-[#081B3D]" />
          </button>
          <button
            onClick={() => router.push(`/dashboard/${sector}/inventory/new`)}
            className="bg-[#081B3D] text-white px-4 py-3 rounded-full flex items-center gap-2 shadow-lg active:scale-95 transition-transform"
          >
            <Plus className="w-5 h-5" strokeWidth={2.5} />
            <span className="text-[13px] font-bold">Add Item</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2 mb-5">
        <StatCard icon={<Box className="w-4 h-4" />} value={stats.total} label="Total" iconBg="bg-blue-50" iconColor="text-blue-600" />
        <StatCard icon={<AlertTriangle className="w-4 h-4" />} value={stats.low} label="Low" iconBg="bg-orange-50" iconColor="text-orange-500" />
        <StatCard icon={<XCircle className="w-4 h-4" />} value={stats.out} label="Out" iconBg="bg-red-50" iconColor="text-red-500" />
        <StatCard icon={<Wallet className="w-4 h-4" />} value={compactNaira(stats.value)} label="Value" iconBg="bg-green-50" iconColor="text-green-600" small />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
        {[
          { key: 'all', label: `All (${stats.total})` },
          { key: 'low', label: `Low Stock (${stats.low})` },
          { key: 'out', label: `Out of Stock (${stats.out})` },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`whitespace-nowrap px-4 py-2.5 rounded-full text-[13px] font-bold transition-all ${
              activeTab === t.key ? 'bg-[#081B3D] text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Search + filter */}
      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search items..."
          className="w-full pl-12 pr-14 py-3.5 rounded-2xl bg-white border border-gray-200 text-[#081B3D] placeholder:text-gray-400 font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all"
        />
        <button
          onClick={() => setShowFilterModal(true)}
          className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl relative ${activeFilterCount > 0 ? 'bg-[#081B3D]' : 'bg-gray-50'}`}
        >
          <SlidersHorizontal className={`w-5 h-5 ${activeFilterCount > 0 ? 'text-white' : 'text-[#081B3D]'}`} />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#F5A623] text-white text-[9px] font-extrabold rounded-full flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* List */}
      <div className="flex flex-col gap-3">
        {items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-[#081B3D] font-bold mb-1">
              {hasFilters ? 'No matching items' : 'No items yet'}
            </h3>
            <p className="text-gray-500 text-sm mb-4">
              {hasFilters ? 'Try adjusting your search or filters.' : 'Add your first material or product.'}
            </p>
            {!hasFilters && (
              <button
                onClick={() => router.push(`/dashboard/${sector}/inventory/new`)}
                className="text-[#F5A623] font-bold text-sm"
              >
                + Add your first item
              </button>
            )}
          </div>
        ) : (
          items.map(item => {
            const status = getStatus(item);
            return (
              <button
                key={item.id}
                onClick={() => router.push(`/dashboard/${sector}/inventory/view?id=${item.id}`)}
                className="bg-white rounded-[20px] p-3 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 active:scale-[0.98] transition-transform text-left flex items-center gap-3 w-full"
              >
                <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.item_name} className="w-full h-full object-cover" />
                  ) : (
                    <Package className="w-6 h-6 text-gray-400" strokeWidth={1.5} />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-extrabold text-[#081B3D] text-[14px] leading-tight line-clamp-1">{item.item_name}</h3>
                  <p className="text-gray-500 text-[11px] font-medium mt-0.5 line-clamp-1">
                    {item.category}{item.supplier ? ` • ${item.supplier}` : ''}
                  </p>
                  <div className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${status.color}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </div>
                </div>

                <div className="text-right flex-shrink-0">
                  <p className="font-extrabold text-[#081B3D] text-[15px] leading-tight">
                    {Number(item.quantity_on_hand || 0).toLocaleString()}{' '}
                    <span className="text-[12px]">{shortUnit(item.unit)}</span>
                  </p>
                  <p className="text-gray-400 text-[11px] font-bold mt-0.5">
                    {formatNaira(item.unit_cost)}/{shortUnit(item.unit)}
                  </p>
                </div>
              </button>
            );
          })
        )}

        {hasMore && (
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="mt-4 w-full bg-white border border-gray-200 text-[#081B3D] font-bold text-sm py-4 rounded-2xl shadow-sm active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            {loadingMore ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Load Next 15 Items'}
          </button>
        )}
      </div>

      {/* Filter modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Sort & Filter</h2>
              <button onClick={() => setShowFilterModal(false)} className="p-2 bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-5">
              <p className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-2">Sort By</p>
              <div className="flex flex-wrap gap-2">
                {SORT_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setSort(opt.value)}
                    className={`px-3 py-2 rounded-full text-[12px] font-bold transition-all ${
                      sort === opt.value ? 'bg-[#081B3D] text-white' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {categories.length > 0 && (
              <div className="mb-5">
                <p className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-2">Category</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setFilterCategory('')}
                    className={`px-3 py-2 rounded-full text-[12px] font-bold ${
                      !filterCategory ? 'bg-[#081B3D] text-white' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    All
                  </button>
                  {categories.map(c => (
                    <button
                      key={c.id}
                      onClick={() => setFilterCategory(c.name)}
                      className={`px-3 py-2 rounded-full text-[12px] font-bold ${
                        filterCategory === c.name ? 'bg-[#081B3D] text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {suppliers.length > 0 && (
              <div className="mb-5">
                <p className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-2">Supplier</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setFilterSupplier('')}
                    className={`px-3 py-2 rounded-full text-[12px] font-bold ${
                      !filterSupplier ? 'bg-[#081B3D] text-white' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    All
                  </button>
                  {suppliers.map(s => (
                    <button
                      key={s}
                      onClick={() => setFilterSupplier(s)}
                      className={`px-3 py-2 rounded-full text-[12px] font-bold ${
                        filterSupplier === s ? 'bg-[#081B3D] text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 mt-2">
              <button
                onClick={() => { setSort('recent'); setFilterCategory(''); setFilterSupplier(''); }}
                className="flex-1 bg-gray-100 text-[#081B3D] font-bold py-3 rounded-full text-sm"
              >
                Reset
              </button>
              <button
                onClick={() => setShowFilterModal(false)}
                className="flex-[2] bg-[#081B3D] text-white font-bold py-3 rounded-full text-sm"
              >
                Apply
              </button>
            </div>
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

function StatCard({ icon, value, label, iconBg, iconColor, small }) {
  return (
    <div className="bg-white rounded-2xl p-2.5 flex flex-col items-center justify-center shadow-sm border border-gray-100">
      <div className={`w-7 h-7 rounded-full ${iconBg} flex items-center justify-center mb-1 ${iconColor}`}>
        {icon}
      </div>
      <span className={`text-[#081B3D] font-extrabold leading-tight ${small ? 'text-[12px]' : 'text-[15px]'}`}>
        {value}
      </span>
      <span className="text-gray-500 text-[9px] font-bold uppercase mt-0.5 text-center leading-tight">{label}</span>
    </div>
  );
}
