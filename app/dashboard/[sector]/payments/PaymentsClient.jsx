'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabaseClient';
import { ArrowLeft, Wallet, Loader2, ChevronRight, CheckCircle2 } from 'lucide-react';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
];

function rangeFor(filter) {
  const now = new Date();
  if (filter === 'today') {
    return { from: new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString() };
  }
  if (filter === 'week') {
    const s = new Date(now); s.setDate(now.getDate() - 7); s.setHours(0, 0, 0, 0);
    return { from: s.toISOString() };
  }
  if (filter === 'month') {
    return { from: new Date(now.getFullYear(), now.getMonth(), 1).toISOString() };
  }
  return {};
}

const naira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');
const formatDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const opts = { day: 'numeric', month: 'short' };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString('en-NG', opts);
};

export default function PaymentsClient() {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;

  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState({ total: 0, this_month: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [businessId, setBusinessId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  const fetchPayments = async (pageNum = 1, filterKey = filter) => {
    try {
      if (pageNum === 1) setLoading(true); else setLoadingMore(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      let currentBizId = businessId;
      if (!currentBizId) {
        const { data: business } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
        if (!business) return;
        currentBizId = business.id;
        setBusinessId(business.id);
      }
      const { from, to } = rangeFor(filterKey);
      const qs = new URLSearchParams({ business_id: currentBizId, page: String(pageNum), limit: '15' });
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const res = await fetch(`/api/payments?${qs.toString()}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
      const result = await res.json();
      if (result.success) {
        setHasMore(result.hasMore);
        setStats(result.stats || { total: 0, this_month: 0, count: 0 });
        if (pageNum === 1) setPayments(result.payments);
        else setPayments(prev => {
          const existing = new Set(prev.map(p => p.id));
          return [...prev, ...result.payments.filter(p => !existing.has(p.id))];
        });
        setPage(pageNum);
      } else {
        showToast(result.error || 'Failed to load payments');
      }
    } catch (err) {
      showToast('Failed to load payments');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => { fetchPayments(1, filter); /* eslint-disable-next-line */ }, [filter]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading payments...</p>
      </div>
    );
  }

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push(`/dashboard/${sector}`)} className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center">
          <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
        </button>
        <div>
          <h1 className="text-[22px] font-extrabold text-[#081B3D]">Payments</h1>
          <p className="text-xs text-gray-500 font-medium">Every payment across all orders</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-1.5 mb-2">
            <Wallet className="w-3.5 h-3.5 text-[#F5A623]" />
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Total</span>
          </div>
          <p className="text-base font-extrabold text-[#081B3D]">{naira(stats.total)}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-1.5 mb-2">
            <Wallet className="w-3.5 h-3.5 text-[#00A651]" />
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Month</span>
          </div>
          <p className="text-base font-extrabold text-[#081B3D]">{naira(stats.this_month)}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-1.5 mb-2">
            <Wallet className="w-3.5 h-3.5 text-[#081B3D]" />
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Count</span>
          </div>
          <p className="text-base font-extrabold text-[#081B3D]">{stats.count}</p>
        </div>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${filter === f.key ? 'bg-[#081B3D] text-white' : 'bg-white text-[#081B3D] border border-gray-200'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {payments.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center shadow-sm border border-gray-100">
          <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-4">
            <Wallet className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-[#081B3D] font-extrabold mb-1">No payments yet</h3>
          <p className="text-gray-500 text-sm">Record a payment on any order to see it here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map(p => (
            <button key={p.id} onClick={() => p.order_id && router.push(`/dashboard/${sector}/orders/view?id=${p.order_id}`)}
              className="w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3 text-left active:scale-[0.99] transition-transform">
              <div className="w-10 h-10 rounded-full bg-[#F5A623]/10 flex items-center justify-center flex-shrink-0">
                <Wallet className="w-5 h-5 text-[#F5A623]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[#081B3D] text-sm truncate">{p.customer_name || 'Unknown customer'}</p>
                <p className="text-xs text-gray-500 truncate">{p.order_title || 'Order'} · {formatDate(p.created_at)}</p>
                {p.note && <p className="text-[11px] text-gray-400 truncate mt-0.5">{p.note}</p>}
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-extrabold text-[#081B3D] text-sm">{naira(p.amount)}</p>
                {p.order_id && <ChevronRight className="w-4 h-4 text-gray-300 ml-auto mt-1" />}
              </div>
            </button>
          ))}
          {hasMore && (
            <button onClick={() => fetchPayments(page + 1, filter)} disabled={loadingMore}
              className="w-full py-3 rounded-full bg-white border border-gray-200 text-[#081B3D] font-bold text-sm disabled:opacity-50">
              {loadingMore ? 'Loading...' : 'Load more'}
            </button>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-[#081B3D] text-white px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 animate-fade-in flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-400" /> {toast}
        </div>
      )}
    </div>
  );
}
