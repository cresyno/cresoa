'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabaseClient';
import { ArrowLeft, TrendingUp, ShoppingBag, Users, Loader2, AlertTriangle } from 'lucide-react';

const naira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');

export default function AnalyticsClient() {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const { data: business } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
        if (!business) return;
        const res = await fetch(`/api/analytics?business_id=${business.id}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const result = await res.json();
        if (result.success) setData(result);
        else setToast(result.error || 'Failed to load analytics');
      } catch {
        setToast('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading analytics...</p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const trend = data?.monthly_trend || [];
  const statusList = data?.order_status || [];
  const topCustomers = data?.top_customers || [];
  const maxTrend = Math.max(1, ...trend.map(t => t.revenue));
  const totalStatus = statusList.reduce((s, x) => s + x.count, 0) || 1;

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push(`/dashboard/${sector}`)} className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center">
          <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
        </button>
        <div>
          <h1 className="text-[22px] font-extrabold text-[#081B3D]">Analytics</h1>
          <p className="text-xs text-gray-500 font-medium">Revenue, orders, and customers</p>
        </div>
      </div>

      <div className="bg-gradient-to-br from-[#0A1C3A] to-[#081B3D] rounded-3xl p-5 mb-4 text-white shadow-lg">
        <div className="flex items-center gap-2 mb-1.5">
          <TrendingUp className="w-4 h-4 text-[#F5A623]" />
          <span className="text-[11px] font-bold uppercase tracking-wide text-blue-200">Total Revenue</span>
        </div>
        <p className="text-3xl font-extrabold mb-3">{naira(stats.total_revenue)}</p>
        <div className="flex items-center justify-between text-xs">
          <div>
            <p className="text-blue-200 font-medium">This month</p>
            <p className="font-bold mt-0.5">{naira(stats.month_revenue)}</p>
          </div>
          <div className="text-right">
            <p className="text-blue-200 font-medium">Avg order value</p>
            <p className="font-bold mt-0.5">{naira(stats.avg_order_value)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <ShoppingBag className="w-4 h-4 text-[#F5A623] mb-2" />
          <p className="text-lg font-extrabold text-[#081B3D]">{stats.total_orders || 0}</p>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Orders</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <Users className="w-4 h-4 text-[#00A651] mb-2" />
          <p className="text-lg font-extrabold text-[#081B3D]">{stats.total_customers || 0}</p>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Customers</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <Users className="w-4 h-4 text-[#081B3D] mb-2" />
          <p className="text-lg font-extrabold text-[#081B3D]">{stats.new_customers_month || 0}</p>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">New / mo</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
        <h2 className="text-sm font-extrabold text-[#081B3D] mb-4">Revenue — last 6 months</h2>
        <div className="flex items-end gap-2 h-32">
          {trend.map(t => {
            const h = Math.max(4, Math.round((t.revenue / maxTrend) * 100));
            return (
              <div key={t.month} className="flex-1 flex flex-col items-center gap-1.5 h-full">
                <div className="w-full flex-1 flex flex-col justify-end">
                  <div
                    className="w-full bg-gradient-to-t from-[#F5A623] to-[#F5A623]/70 rounded-t-lg"
                    style={{ height: `${h}%` }}
                    title={naira(t.revenue)}
                  />
                </div>
                <span className="text-[10px] font-bold text-gray-500">{t.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {statusList.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
          <h2 className="text-sm font-extrabold text-[#081B3D] mb-4">Order status</h2>
          <div className="space-y-3">
            {statusList.slice(0, 6).map(s => {
              const pct = Math.round((s.count / totalStatus) * 100);
              return (
                <div key={s.status}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-[#081B3D]">{s.status}</span>
                    <span className="text-xs font-bold text-gray-500">{s.count} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#081B3D] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
        <h2 className="text-sm font-extrabold text-[#081B3D] mb-4">Top customers</h2>
        {topCustomers.length === 0 ? (
          <p className="text-xs text-gray-500">No payments recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {topCustomers.map((c, i) => (
              <div key={c.id} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#F5A623]/10 flex items-center justify-center text-[#F5A623] font-extrabold text-xs">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#081B3D] truncate">{c.name}</p>
                  <p className="text-[11px] text-gray-500">{c.orders_count} order{c.orders_count !== 1 ? 's' : ''}</p>
                </div>
                <span className="text-sm font-extrabold text-[#081B3D]">{naira(c.total_spent)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-[#081B3D] text-white px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-orange-400" /> {toast}
        </div>
      )}
    </div>
  );
}
