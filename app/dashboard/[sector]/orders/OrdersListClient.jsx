'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabaseClient';
import { 
  Search, Plus, ChevronRight, ClipboardList, Clock, AlertCircle, Loader2
} from 'lucide-react';

export default function OrdersPage() {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [businessId, setBusinessId] = useState(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('All');

  const fetchOrders = async (pageNum = 1) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      let currentBizId = businessId;
      if (!currentBizId) {
        const { data: business } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
        if (!business) return;
        currentBizId = business.id;
        setBusinessId(business.id);
      }

      const res = await fetch(`/api/orders?business_id=${currentBizId}&page=${pageNum}&limit=15`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      const result = await res.json();
      
      if (result.success) {
        setHasMore(result.hasMore);
        if (pageNum === 1) {
          setOrders(result.orders);
        } else {
          // Prevent duplicates by filtering out IDs that already exist
          setOrders(prev => {
            const existingIds = new Set(prev.map(o => o.id));
            const newOrders = result.orders.filter(o => !existingIds.has(o.id));
            return [...prev, ...newOrders];
          });
        }
      }
    } catch (err) {
      console.error("Failed to load orders", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchOrders(1);
  }, []);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchOrders(nextPage);
  };

  const stats = useMemo(() => {
    let total = orders.length;
    let inProgress = 0;
    let overdue = 0;
    const today = new Date().toISOString().split('T')[0];

    orders.forEach(o => {
      if (!['Delivered', 'Completed'].includes(o.current_status)) {
        inProgress++;
        if (o.due_date && o.due_date < today) overdue++;
      }
    });
    return { total, inProgress, overdue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const searchMatch = 
        o.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.customers?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.id?.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (!searchMatch) return false;

      if (activeTab === 'All') return true;
      if (activeTab === 'In Progress') return !['Delivered', 'Completed'].includes(o.current_status);
      if (activeTab === 'Ready') return o.current_status === 'Ready';
      if (activeTab === 'Completed') return ['Delivered', 'Completed'].includes(o.current_status);
      return true;
    });
  }, [orders, searchQuery, activeTab]);

  const formatNaira = (amount) => '₦' + Number(amount || 0).toLocaleString('en-NG');

  const getStatusColor = (status) => {
    switch (status) {
      case 'Cutting':
      case 'Sewing':
      case 'Order placed':
        return 'bg-blue-100 text-blue-700';
      case 'Ready':
        return 'bg-green-100 text-green-700';
      case 'Delivered':
      case 'Completed':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading orders...</p>
      </div>
    );
  }

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-[32px] font-extrabold text-[#081B3D] tracking-tight leading-none mb-1">Orders</h1>
          <p className="text-gray-500 text-[13px] font-medium">Manage your business orders</p>
        </div>
        <button 
          onClick={() => router.push(`/dashboard/${sector}/orders/new`)}
          className="bg-[#081B3D] text-white px-4 py-3 rounded-full flex items-center gap-2 shadow-lg active:scale-95 transition-transform"
        >
          <Plus className="w-5 h-5" strokeWidth={2.5} />
          <span className="text-[13px] font-bold">New Order</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Search orders or customers" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white border border-gray-200 text-[#081B3D] placeholder:text-gray-400 font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white rounded-2xl p-3 flex flex-col items-center justify-center shadow-sm border border-gray-100">
          <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center mb-1">
            <ClipboardList className="w-4 h-4 text-blue-600" />
          </div>
          <span className="text-[#081B3D] font-extrabold text-lg leading-tight">{stats.total}</span>
          <span className="text-gray-500 text-[10px] font-bold uppercase">Total Orders</span>
        </div>
        <div className="bg-white rounded-2xl p-3 flex flex-col items-center justify-center shadow-sm border border-gray-100">
          <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center mb-1">
            <Clock className="w-4 h-4 text-green-600" />
          </div>
          <span className="text-[#081B3D] font-extrabold text-lg leading-tight">{stats.inProgress}</span>
          <span className="text-gray-500 text-[10px] font-bold uppercase">In Progress</span>
        </div>
        <div className="bg-white rounded-2xl p-3 flex flex-col items-center justify-center shadow-sm border border-gray-100">
          <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center mb-1">
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
          <span className="text-[#081B3D] font-extrabold text-lg leading-tight">{stats.overdue}</span>
          <span className="text-gray-500 text-[10px] font-bold uppercase">Overdue</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
        {['All', 'In Progress', 'Ready', 'Completed'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap px-5 py-2.5 rounded-full text-[13px] font-bold transition-all ${
              activeTab === tab 
                ? 'bg-[#081B3D] text-white shadow-md' 
                : 'bg-white text-gray-500 border border-gray-200'
            }`}
          >
            {tab === 'All' ? 'All Orders' : tab}
          </button>
        ))}
      </div>

      {/* Orders List */}
      <div className="flex flex-col gap-4">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
            <ClipboardList className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-[#081B3D] font-bold mb-1">No orders found</h3>
            <p className="text-gray-500 text-sm">Try changing your search or filters.</p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const outstanding = Math.max(0, Number(order.price || 0) - Number(order.amount_paid || 0));
            const isPaid = outstanding === 0;
            const progressPercent = Math.min(100, (Number(order.amount_paid || 0) / Number(order.price || 1)) * 100);
            const today = new Date().toISOString().split('T')[0];
            const isOverdue = order.due_date && order.due_date < today && !['Delivered', 'Completed'].includes(order.current_status);

            return (
              <div 
                key={order.id}
                onClick={() => router.push(`/dashboard/${sector}/orders/view?id=${order.id}`)}
                className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 active:scale-[0.98] transition-transform cursor-pointer"
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                      <ClipboardList className="w-6 h-6 text-blue-600" strokeWidth={1.5} />
                    </div>
                    <div>
                      <h3 className="text-[#081B3D] font-extrabold text-[15px] leading-tight line-clamp-1">{order.title}</h3>
                      <p className="text-gray-500 text-[12px] font-medium mt-0.5">
                        {order.id.substring(0,6).toUpperCase()} • {order.customers?.name || 'Walk-in'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold capitalize ${getStatusColor(order.current_status)}`}>
                      {order.current_status}
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300" />
                  </div>
                </div>

                {order.due_date && (
                  <div className={`flex items-center gap-1 text-[11px] font-bold mb-4 ${isOverdue ? 'text-red-500' : 'text-gray-400'}`}>
                    <Clock className="w-3 h-3" />
                    {isOverdue ? 'Overdue: ' : 'Due: '} 
                    {new Date(order.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                )}

                <div className="h-[1px] bg-gray-50 w-full mb-3"></div>

                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-gray-400 text-[10px] font-bold uppercase tracking-wider mb-0.5">Outstanding Balance</p>
                    <p className={`font-extrabold text-[16px] ${isPaid ? 'text-green-600' : 'text-[#081B3D]'}`}>
                      {isPaid ? '₦0' : formatNaira(outstanding)}
                    </p>
                  </div>
                  
                  <div className="flex flex-col items-end gap-1.5">
                    {isPaid ? (
                      <div className="flex items-center gap-1 text-green-600">
                        <div className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <span className="text-[11px] font-bold">Paid in full</span>
                      </div>
                    ) : (
                      <>
                        <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#081B3D] rounded-full" style={{ width: `${progressPercent}%` }}></div>
                        </div>
                        <span className="text-[10px] font-bold text-gray-400">{Math.round(progressPercent)}% Complete</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Load More Button */}
        {hasMore && activeTab === 'All' && !searchQuery && (
          <button 
            onClick={handleLoadMore} 
            disabled={loadingMore}
            className="mt-4 w-full bg-white border border-gray-200 text-[#081B3D] font-bold text-sm py-4 rounded-2xl shadow-sm active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            {loadingMore ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Load Next 15 Orders'}
          </button>
        )}
      </div>
    </div>
  );
}
