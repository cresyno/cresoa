'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabaseClient';
import { 
  Search, Plus, User, Phone, Mail, ShoppingBag, ChevronRight, 
  Loader2, X, CheckCircle2, Users, Activity, AlertTriangle
} from 'lucide-react';

export default function CustomersPage() {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [businessId, setBusinessId] = useState(null);
  
  // UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [toast, setToast] = useState('');
  const [limitError, setLimitError] = useState(null);

  // Add Form State
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchCustomers = async (pageNum = 1) => {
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

      const res = await fetch(`/api/customers?business_id=${currentBizId}&page=${pageNum}&limit=15`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      const result = await res.json();
      
      if (result.success) {
        setHasMore(result.hasMore);
        if (pageNum === 1) setCustomers(result.customers);
        else {
          setCustomers(prev => {
            const existingIds = new Set(prev.map(c => c.id));
            const newCustomers = result.customers.filter(c => !existingIds.has(c.id));
            return [...prev, ...newCustomers];
          });
        }
      }
    } catch (err) {
      console.error("Failed to load customers", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => { fetchCustomers(1); }, []);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchCustomers(nextPage);
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    setSaving(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ business_id: businessId, name: newName, phone: newPhone, email: newEmail })
      });
      
      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (result.code === 'LIMIT_REACHED') {
          setLimitError({
            message: result.error || 'You have reached your plan limit.',
            plan: result.plan,
            limit: result.limit,
            resource: result.resource || 'customers',
          });
          setShowAddModal(false);
          return;
        }
        throw new Error(result.error || 'Failed to create customer');
      }

      await fetchCustomers(1); // Refresh list
      setShowAddModal(false);
      setNewName(''); setNewPhone(''); setNewEmail('');
      showToast('Customer added successfully');
    } catch (err) {
      showToast('Failed to add customer');
    } finally {
      setSaving(false);
    }
  };

  // Derived Stats
  const stats = useMemo(() => {
    const total = customers.length;
    const active = customers.filter(c => c.isActive).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    if (!searchQuery) return customers;
    const q = searchQuery.toLowerCase();
    return customers.filter(c => 
      c.name?.toLowerCase().includes(q) || 
      c.phone?.includes(q) || 
      c.email?.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const formatNaira = (amount) => '₦' + Number(amount || 0).toLocaleString('en-NG');

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading customers...</p>
      </div>
    );
  }

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-[32px] font-extrabold text-[#081B3D] tracking-tight leading-none mb-1">Customers</h1>
          <p className="text-gray-500 text-[13px] font-medium">Manage your customers</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-[#081B3D] text-white px-4 py-3 rounded-full flex items-center gap-2 shadow-lg active:scale-95 transition-transform"
        >
          <Plus className="w-5 h-5" strokeWidth={2.5} />
          <span className="text-[13px] font-bold">Add Customer</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Search customers..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white border border-gray-200 text-[#081B3D] placeholder:text-gray-400 font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all"
        />
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white rounded-2xl p-3 flex flex-col items-center justify-center shadow-sm border border-gray-100">
          <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center mb-1">
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <span className="text-[#081B3D] font-extrabold text-lg leading-tight">{stats.total}</span>
          <span className="text-gray-500 text-[10px] font-bold uppercase">Total</span>
        </div>
        <div className="bg-white rounded-2xl p-3 flex flex-col items-center justify-center shadow-sm border border-gray-100">
          <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center mb-1">
            <Activity className="w-4 h-4 text-green-600" />
          </div>
          <span className="text-[#081B3D] font-extrabold text-lg leading-tight">{stats.active}</span>
          <span className="text-gray-500 text-[10px] font-bold uppercase">Active</span>
        </div>
        <div className="bg-white rounded-2xl p-3 flex flex-col items-center justify-center shadow-sm border border-gray-100">
          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center mb-1">
            <User className="w-4 h-4 text-gray-500" />
          </div>
          <span className="text-[#081B3D] font-extrabold text-lg leading-tight">{stats.inactive}</span>
          <span className="text-gray-500 text-[10px] font-bold uppercase">Inactive</span>
        </div>
      </div>

      {/* List */}
      <div className="flex flex-col gap-3">
        {filteredCustomers.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
            <User className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-[#081B3D] font-bold mb-1">No customers found</h3>
            <p className="text-gray-500 text-sm">Try changing your search or add a new customer.</p>
          </div>
        ) : (
          filteredCustomers.map((customer) => (
            <div 
              key={customer.id} 
              onClick={() => router.push(`/dashboard/${sector}/customers/view?id=${customer.id}`)}
              className="bg-white rounded-[24px] p-4 shadow-sm border border-gray-100 active:scale-[0.98] transition-transform cursor-pointer"
            >
              <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-extrabold text-lg flex-shrink-0">
                  {customer.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="flex-1">
                  <h3 className="text-[#081B3D] font-extrabold text-[15px] leading-tight line-clamp-1">{customer.name || 'Unnamed Customer'}</h3>
                  <div className="flex items-center gap-3 mt-1 text-gray-500">
                    <span className="text-[11px] font-medium flex items-center gap-1"><Phone className="w-3 h-3" /> {customer.phone || 'No phone'}</span>
                    {customer.email && <span className="text-[11px] font-medium flex items-center gap-1"><Mail className="w-3 h-3" /> {customer.email}</span>}
                  </div>
                </div>
                <div className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold flex items-center gap-1 ${customer.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${customer.isActive ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                  {customer.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>

              <div className="h-[1px] bg-gray-50 w-full mb-3"></div>

              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <ShoppingBag className="w-4 h-4" />
                    <span className="text-xs font-bold">{customer.orderCount} orders</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <span className="text-xs font-bold">{formatNaira(customer.totalSpent)} spent</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </div>
            </div>
          ))
        )}

        {/* Load More */}
        {hasMore && !searchQuery && (
          <button 
            onClick={handleLoadMore} 
            disabled={loadingMore}
            className="mt-4 w-full bg-white border border-gray-200 text-[#081B3D] font-bold text-sm py-4 rounded-2xl shadow-sm active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            {loadingMore ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Load Next 15 Customers'}
          </button>
        )}
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4 pb-4 sm:items-center sm:p-0">
          <form onSubmit={handleAddCustomer} className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Add Customer</h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex flex-col gap-4 mb-6">
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Full Name *</label>
                <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g., Taiwo Abraham" required className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Phone Number *</label>
                <input type="tel" value={newPhone} onChange={e => setNewPhone(e.target.value)} placeholder="08012345678" required className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Email (Optional)</label>
                <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="customer@email.com" className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
            </div>
            
            <button type="submit" disabled={saving} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Customer'}
            </button>
          </form>
        </div>
      )}

      {/* Plan Limit Reached Modal */}
      {limitError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 animate-slide-up">
            <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center mb-4 mx-auto">
              <AlertTriangle className="w-8 h-8 text-[#F5A623]" />
            </div>
            <h2 className="text-xl font-extrabold text-[#081B3D] text-center mb-2">Plan Limit Reached</h2>
            <p className="text-gray-500 text-sm text-center mb-6">{limitError.message}</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setLimitError(null)} className="flex-1 bg-gray-100 text-[#081B3D] font-bold py-3.5 rounded-full active:scale-[0.98] transition-transform">Close</button>
              <button type="button" onClick={() => { setLimitError(null); router.push(`/dashboard/${sector}/billing`); }} className="flex-1 bg-[#081B3D] text-white font-bold py-3.5 rounded-full shadow-lg active:scale-[0.98] transition-transform">Upgrade</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-[#081B3D] text-white px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 animate-fade-in flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-400" /> {toast}
        </div>
      )}

    </div>
  );
}
