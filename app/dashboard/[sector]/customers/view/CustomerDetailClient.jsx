'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../../lib/supabaseClient';
import { MeasurementForm } from '../../../../../components/MeasurementForm';
import { 
  ArrowLeft, Phone, Mail, MapPin, MessageCircle, FileText, MoreVertical, 
  ChevronRight, X, Edit2, Trash2, ClipboardList, Wallet, CheckCircle2, 
  Loader2, AlertCircle, ShoppingBag, Send
} from 'lucide-react';

export default function CustomerProfilePage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const sector = params.sector;
  const customerId = searchParams.get('id');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [businessId, setBusinessId] = useState(null);
  
  // Data State
  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);

  // UI State
  const [activeTab, setActiveTab] = useState('orders');
  const [showMenu, setShowMenu] = useState(false);
  const [toast, setToast] = useState('');

  // Modals
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMeasurementsModal, setShowMeasurementsModal] = useState(false); // NEW
  const [actionLoading, setActionLoading] = useState(false);

  // Edit Form State
  const [editForm, setEditForm] = useState({ name: '', phone: '', email: '', address: '', notes: '' });
  const [tempMeasurements, setTempMeasurements] = useState({}); // NEW

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.replace('/login'); return; }

      const { data: biz } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
      if (!biz) return;
      setBusinessId(biz.id);

      const res = await fetch(`/api/customers/${customerId}?business_id=${biz.id}`, {
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to load customer');

      setCustomer(result.customer);
      setOrders(result.orders || []);
      
      setEditForm({
        name: result.customer.name || '',
        phone: result.customer.phone || '',
        email: result.customer.email || '',
        address: result.customer.address || '',
        notes: result.customer.notes || ''
      });
      setTempMeasurements(result.customer.measurements || {});

      if (result.orders && result.orders.length > 0) {
        const orderIds = result.orders.map(o => o.id);
        const { data: payData } = await supabase
          .from('payment_records')
          .select('*')
          .in('order_id', orderIds)
          .order('created_at', { ascending: false });
        setPayments(payData || []);
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [customerId]);

  const stats = useMemo(() => {
    let totalSpent = 0;
    let totalOwing = 0;
    
    orders.forEach(o => {
      totalSpent += Number(o.amount_paid || 0);
      totalOwing += Math.max(0, Number(o.price || 0) - Number(o.amount_paid || 0));
    });

    const lastPayment = payments.length > 0 ? payments[0] : null;

    return { totalSpent, totalOwing, totalOrders: orders.length, lastPayment };
  }, [orders, payments]);

  const formatNaira = (amount) => '₦' + Number(amount || 0).toLocaleString('en-NG');
  const formatDate = (date) => !date ? 'N/A' : new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const handleCall = () => { if (customer?.phone) window.open(`tel:${customer.phone}`); };
  const handleSMS = () => { if (customer?.phone) window.open(`sms:${customer.phone}`); };
  const handleWhatsApp = () => {
    if (!customer?.phone) return;
    let clean = customer.phone.replace(/\D/g, '');
    if (clean.startsWith('0')) clean = '234' + clean.slice(1);
    window.open(`https://wa.me/${clean}`, '_blank');
  };

  // Save Basic Info (Name, Phone, Email, Address, Notes)
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const payload = {
        name: editForm.name,
        phone: editForm.phone,
        email: editForm.email,
        address: editForm.address,
        notes: editForm.notes,
        measurements: customer.measurements // Keep existing measurements
      };

      const res = await fetch(`/api/customers/${customerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Failed to update');
      
      await loadData();
      setShowEditModal(false);
      showToast('Customer details updated');
    } catch (err) {
      showToast('Failed to update customer');
    } finally {
      setActionLoading(false);
    }
  };

  // Save Measurements Only
  const handleSaveMeasurements = async () => {
    setActionLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const payload = {
        name: customer.name, // Keep existing
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        notes: customer.notes,
        measurements: tempMeasurements // Only update measurements
      };

      const res = await fetch(`/api/customers/${customerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Failed to update measurements');
      
      await loadData();
      setShowMeasurementsModal(false);
      showToast('Measurements saved successfully');
    } catch (err) {
      showToast('Failed to save measurements');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    setActionLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/customers/${customerId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      if (!res.ok) throw new Error('Failed to delete');
      
      router.push(`/dashboard/${sector}/customers`);
    } catch (err) {
      showToast('Failed to delete customer');
      setActionLoading(false);
    }
  };

  if (loading) return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
      <p className="text-[#081B3D] font-bold text-sm">Loading profile...</p>
    </div>
  );

  if (error || !customer) return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 text-center">
      <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
      <h2 className="text-xl font-extrabold text-[#081B3D] mb-2">Profile Error</h2>
      <p className="text-gray-500 mb-6">{error}</p>
      <button onClick={() => router.back()} className="bg-[#081B3D] text-white px-8 py-3 rounded-full font-bold">Go Back</button>
    </div>
  );

  const initials = customer.name ? customer.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';
  const hasMeasurements = customer.measurements && Object.keys(customer.measurements).length > 0;

  return (
    <div className="px-5 pt-2 pb-28 max-w-lg mx-auto font-sans min-h-full">
      
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push(`/dashboard/${sector}/customers`)} className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100">
            <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
          </button>
          <div>
            <h1 className="text-[22px] font-extrabold text-[#081B3D] leading-tight">Customer Details</h1>
            <p className="text-gray-500 text-[11px] font-bold uppercase tracking-wider">ID: {customer.id.slice(0,8)}</p>
          </div>
        </div>
        
        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100">
            <MoreVertical className="w-5 h-5 text-[#081B3D]" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-12 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 p-2 overflow-hidden animate-fade-in">
              <button onClick={() => { setShowMenu(false); setShowDeleteModal(true); }} className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                <Trash2 className="w-4 h-4" /> Delete Customer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* PROFILE CARD */}
      <div className="bg-white rounded-[28px] p-5 shadow-sm border border-gray-100 flex gap-4 mb-6">
        <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-extrabold text-2xl flex-shrink-0">
          {initials}
        </div>
        
        <div className="flex-1">
          <h2 className="text-xl font-extrabold text-[#081B3D] leading-tight mb-1">{customer.name}</h2>
          <div className="flex flex-col gap-1 mt-2">
            <p className="text-gray-500 text-xs font-semibold flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {customer.phone || 'No phone'}</p>
            <p className="text-gray-500 text-xs font-semibold flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {customer.email || 'No email'}</p>
            <p className="text-gray-500 text-xs font-semibold flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {customer.address || 'No address'}</p>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="flex justify-between gap-2 mb-6">
        <button onClick={handleCall} className="flex-1 bg-white rounded-2xl py-3 flex flex-col items-center justify-center shadow-sm border border-gray-100 active:scale-95 transition-transform">
          <Phone className="w-5 h-5 text-[#081B3D] mb-1" />
          <span className="text-[10px] font-bold text-gray-600">Call</span>
        </button>
        <button onClick={handleSMS} className="flex-1 bg-white rounded-2xl py-3 flex flex-col items-center justify-center shadow-sm border border-gray-100 active:scale-95 transition-transform">
          <MessageCircle className="w-5 h-5 text-[#081B3D] mb-1" />
          <span className="text-[10px] font-bold text-gray-600">Message</span>
        </button>
        <button onClick={handleWhatsApp} className="flex-1 bg-white rounded-2xl py-3 flex flex-col items-center justify-center shadow-sm border border-gray-100 active:scale-95 transition-transform">
          <Send className="w-5 h-5 text-green-500 mb-1" />
          <span className="text-[10px] font-bold text-gray-600">WhatsApp</span>
        </button>
        <button onClick={() => setActiveTab('orders')} className="flex-1 bg-white rounded-2xl py-3 flex flex-col items-center justify-center shadow-sm border border-gray-100 active:scale-95 transition-transform">
          <ClipboardList className="w-5 h-5 text-[#081B3D] mb-1" />
          <span className="text-[10px] font-bold text-gray-600">Orders</span>
        </button>
      </div>

      {/* TABS */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
        {['orders', 'payments', 'info'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap px-5 py-2.5 rounded-full text-[13px] font-bold capitalize transition-all ${
              activeTab === tab ? 'bg-[#081B3D] text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200'
            }`}
          >
            {tab === 'orders' ? 'Order History' : tab === 'payments' ? 'Payment History' : 'Customer Info'}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: ORDERS */}
      {activeTab === 'orders' && (
        <div className="animate-fade-in flex flex-col gap-3">
          <div className="flex justify-between items-center px-1">
            <h3 className="font-extrabold text-[#081B3D] text-[16px]">Recent Orders</h3>
            <button onClick={() => router.push(`/dashboard/${sector}/orders`)} className="text-[#F5A623] font-bold text-xs flex items-center gap-1">View All <ChevronRight className="w-3 h-3" /></button>
          </div>
          
          {orders.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-3xl border border-dashed border-gray-200">
              <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500 text-sm font-medium">No orders yet.</p>
            </div>
          ) : (
            orders.map((order) => {
              const balance = Math.max(0, Number(order.price || 0) - Number(order.amount_paid || 0));
              return (
                <div 
                  key={order.id}
                  onClick={() => router.push(`/dashboard/${sector}/orders/view?id=${order.id}`)}
                  className="bg-white rounded-[20px] p-4 shadow-sm border border-gray-100 active:scale-[0.98] transition-transform cursor-pointer flex flex-col gap-3"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-[#081B3D] text-[14px] leading-tight">{order.title}</h4>
                        <p className="text-gray-500 text-[11px] font-bold mt-0.5">ORD-{order.id.slice(0,4).toUpperCase()} • {formatDate(order.created_at)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-extrabold text-[14px] ${balance > 0 ? 'text-[#081B3D]' : 'text-green-600'}`}>
                        {balance > 0 ? formatNaira(balance) : '₦0'}
                      </p>
                      <p className={`text-[10px] font-bold uppercase mt-0.5 ${balance > 0 ? 'text-red-500' : 'text-green-600'}`}>
                        {balance > 0 ? 'Due' : 'Paid'}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                     <div className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-md text-[10px] font-extrabold capitalize">
                        {order.current_status}
                     </div>
                     <ChevronRight className="w-4 h-4 text-gray-300" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB CONTENT: PAYMENTS */}
      {activeTab === 'payments' && (
        <div className="animate-fade-in flex flex-col gap-4">
          <div className="bg-[#081B3D] rounded-[24px] p-5 shadow-lg">
            <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-blue-200 text-[10px] font-bold uppercase tracking-wider mb-1">Total Spent</p>
                <h3 className="text-white font-extrabold text-lg">{formatNaira(stats.totalSpent)}</h3>
              </div>
              <div className="text-right">
                <p className="text-blue-200 text-[10px] font-bold uppercase tracking-wider mb-1">Outstanding</p>
                <h3 className={`font-extrabold text-lg ${stats.totalOwing > 0 ? 'text-red-400' : 'text-green-400'}`}>{formatNaira(stats.totalOwing)}</h3>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <p className="text-blue-200 text-[10px] font-bold uppercase tracking-wider">Last Payment</p>
              <div className="text-right">
                <p className="text-white font-bold">{stats.lastPayment ? formatNaira(stats.lastPayment.amount) : 'None'}</p>
                <p className="text-gray-400 text-[10px]">{stats.lastPayment ? formatDate(stats.lastPayment.created_at) : ''}</p>
              </div>
            </div>
          </div>

          <div className={`rounded-2xl p-4 flex items-center gap-3 ${stats.totalOwing > 0 ? 'bg-red-50 border border-red-100' : 'bg-green-50 border border-green-100'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${stats.totalOwing > 0 ? 'bg-red-200' : 'bg-green-200'}`}>
              <CheckCircle2 className={`w-5 h-5 ${stats.totalOwing > 0 ? 'text-red-600' : 'text-green-600'}`} />
            </div>
            <div>
              <p className={`font-bold text-sm ${stats.totalOwing > 0 ? 'text-red-700' : 'text-green-700'}`}>
                {stats.totalOwing > 0 ? 'Customer owes money' : 'Customer is in good standing'}
              </p>
              <p className={`text-xs ${stats.totalOwing > 0 ? 'text-red-500' : 'text-green-600'}`}>
                {stats.totalOwing > 0 ? `Outstanding balance: ${formatNaira(stats.totalOwing)}` : 'No overdue balance'}
              </p>
            </div>
          </div>

          <div className="mt-2">
            <h3 className="font-extrabold text-[#081B3D] text-[16px] mb-3 px-1">Payment Records</h3>
            {payments.length === 0 ? (
              <div className="text-center py-8 bg-white rounded-3xl border border-dashed border-gray-200">
                <Wallet className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500 text-sm font-medium">No payments recorded yet.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {payments.map(p => (
                  <div key={p.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-50 rounded-full flex items-center justify-center">
                        <Wallet className="w-4 h-4 text-green-600" />
                      </div>
                      <div>
                        <p className="font-bold text-[#081B3D] text-sm">{formatNaira(p.amount)}</p>
                        <p className="text-gray-500 text-[11px] font-medium">{p.note || 'Payment'}</p>
                      </div>
                    </div>
                    <p className="text-gray-400 text-[10px] font-bold">{formatDate(p.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: INFO (Notes & Measurements) */}
  {activeTab === 'info' && (
        <div className="animate-fade-in flex flex-col gap-4">
          <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100">
            <h3 className="font-extrabold text-[#081B3D] text-[15px] mb-3">Private Notes</h3>
            <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
              {customer.notes || 'No notes added for this customer.'}
            </p>
          </div>

          <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-[#081B3D] text-[15px]">Measurements</h3>
              <button 
                onClick={() => {
                  setTempMeasurements(customer.measurements || {});
                  setShowMeasurementsModal(true);
                }} 
                className="text-[#F5A623] font-bold text-xs bg-orange-50 px-3 py-1.5 rounded-full active:scale-95 transition-transform"
              >
                {hasMeasurements ? 'Edit' : 'Add'}
              </button>
            </div>

            {hasMeasurements ? (
              <MeasurementForm 
                measurements={customer.measurements} 
                readOnly={true} 
                showNotes={false}
                label=""
              />
            ) : (
              <div className="text-center py-6 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <p className="text-gray-500 text-sm font-medium">No measurements saved.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOTTOM ACTION BAR */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 p-4 pb-6 z-30 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] md:absolute md:bottom-0 md:border-none md:pb-4">
        <div className="max-w-lg mx-auto flex gap-3">
          <button 
            onClick={() => router.push(`/dashboard/${sector}/orders/new?customer_id=${customerId}`)}
            className="flex-[2] bg-[#081B3D] text-white font-bold text-[15px] py-4 rounded-full flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
          >
            <ClipboardList className="w-5 h-5" /> Create New Order
          </button>
          <button 
            onClick={() => setShowEditModal(true)}
            className="flex-1 bg-white text-[#081B3D] border-2 border-gray-200 font-bold text-[15px] py-4 rounded-full flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Edit2 className="w-4 h-4" /> Edit
          </button>
        </div>
      </div>

      {/* EDIT CUSTOMER MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4 pb-4 sm:items-center sm:p-0">
          <form onSubmit={handleEditSubmit} className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 animate-slide-up max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Edit Customer</h2>
              <button type="button" onClick={() => setShowEditModal(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="flex flex-col gap-4 mb-6">
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Full Name</label>
                <input type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} required className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Phone Number</label>
                <input type="tel" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Email Address</label>
                <input type="email" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Address</label>
                <input type="text" value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Private Notes</label>
                <textarea value={editForm.notes} onChange={e => setEditForm({...editForm, notes: e.target.value})} rows={3} className="w-full px-5 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all resize-none" />
              </div>
            </div>
            
            <button type="submit" disabled={actionLoading} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50">
              {actionLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* EDIT MEASUREMENTS MODAL */}
      {showMeasurementsModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 animate-slide-up max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Measurements</h2>
              <button onClick={() => setShowMeasurementsModal(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="mb-6">
              <MeasurementForm 
                measurements={tempMeasurements} 
                onChange={(updated) => setTempMeasurements(updated)} 
                showNotes={false} 
                label="" 
              />
            </div>
            
            <button onClick={handleSaveMeasurements} disabled={actionLoading} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50">
              {actionLoading ? 'Saving...' : 'Save Measurements'}
            </button>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 flex flex-col items-center text-center animate-scale-in">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-extrabold text-[#081B3D] mb-2">Delete Customer?</h3>
            <p className="text-gray-500 text-sm mb-6">This will permanently delete this customer and all their associated orders. This cannot be undone.</p>
            <div className="flex gap-3 w-full">
              <button onClick={() => setShowDeleteModal(false)} disabled={actionLoading} className="flex-1 bg-gray-100 text-[#081B3D] font-bold py-3 rounded-full">Cancel</button>
              <button onClick={handleDelete} disabled={actionLoading} className="flex-1 bg-red-500 text-white font-bold py-3 rounded-full">
                {actionLoading ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 bg-[#081B3D] text-white px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 animate-fade-in flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-400" /> {toast}
        </div>
      )}

    </div>
  );
}            
