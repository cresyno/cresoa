'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../../lib/supabaseClient';
import { 
  ArrowLeft, MoreVertical, Wallet, MessageCircle, ChevronRight, CheckCircle2, 
  Circle, Clock, FileText, Edit2, Copy, Trash2, X, Loader2, AlertCircle, 
  Send, Check, Link2, Share2, Activity
} from 'lucide-react';

const STATUS_FLOW = [
  { value: 'Order placed', label: 'Order Received', short: 'Placed' },
  { value: 'Cutting', label: 'Cutting', short: 'Cutting' },
  { value: 'Sewing', label: 'Sewing', short: 'Sewing' },
  { value: 'Ready', label: 'Ready for Collection', short: 'Ready' },
  { value: 'Delivered', label: 'Delivered', short: 'Delivered' }
];

export default function OrderDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id');
  const sector = params.sector;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [order, setOrder] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [payments, setPayments] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]); // O09 State
  const [businessId, setBusinessId] = useState(null);
  const [copied, setCopied] = useState(false);
  
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [recordingPayment, setRecordingPayment] = useState(false);

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', price: '', due_date: '' });
  const [editing, setEditing] = useState(false);

  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppMessage, setWhatsAppMessage] = useState('');
  const [isEditingMessage, setIsEditingMessage] = useState(false);

  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setShowMenu(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadOrder = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/login'); return; }
      
      const { data: bizData } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
      if (!bizData) { router.push('/setup'); return; }
      setBusinessId(bizData.id);

      // 1. Fetch Order & Customer
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select(`*, customers (id, name, first_name, last_name, phone, email)`)
        .eq('id', orderId)
        .eq('business_id', bizData.id)
        .single();
        
      if (orderError) throw orderError;
      
      setOrder(orderData);
      setCustomer(orderData.customers);
      setNotes(orderData.notes || '');
      setEditForm({ title: orderData.title || '', price: orderData.price || '', due_date: orderData.due_date || '' });

      // 2. Fetch Payments
      const { data: paymentData } = await supabase.from('payment_records').select('*').eq('order_id', orderId).order('created_at', { ascending: false });
      setPayments(paymentData || []);

      // 3. Fetch Activity Logs (O09)
      const { data: logsData } = await supabase
        .from('business_activity_logs')
        .select('*')
        .eq('business_id', bizData.id)
        .eq('details->>order_id', orderId)
        .order('created_at', { ascending: false });
      setActivityLogs(logsData || []);

    } catch (err) {
      setError('We could not load this order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (orderId) loadOrder(); }, [orderId]);

  const statusIndex = useMemo(() => {
    if (!order) return 0;
    const index = STATUS_FLOW.findIndex(item => item.value === (order.current_status || 'Order placed'));
    return index >= 0 ? index : 0;
  }, [order]);

  const balance = useMemo(() => {
    if (!order) return 0;
    return Math.max(0, Number(order.price || 0) - Number(order.amount_paid || 0));
  }, [order]);

  const formatNaira = (amount) => '₦' + Number(amount || 0).toLocaleString('en-NG');
  const formatDate = (date) => !date ? 'Not set' : new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const formatDateTime = (date) => !date ? '' : new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  
  const customerName = customer?.name || customer?.first_name || 'Walk-in Customer';

  const [trackingUrl, setTrackingUrl] = useState('');
  useEffect(() => {
    if (order?.tracking_token) setTrackingUrl(`${window.location.origin}/track/${order.tracking_token}`);
  }, [order]);

  const copyTrackingLink = async () => {
    if (!trackingUrl) return;
    await navigator.clipboard.writeText(trackingUrl);
    setCopied(true); showToast('Tracking link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOnWhatsApp = () => {
    if (!customer?.phone) return showToast('No phone number saved.');
    window.open(`https://wa.me/${customer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Track your order here: ${trackingUrl}`)}`, '_blank');
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const amount = parseFloat(paymentAmount);
    if (!amount || amount <= 0) return;
    setRecordingPayment(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/orders/${orderId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ amount, note: paymentNote || 'Payment recorded' })
      });
      if (!res.ok) throw new Error('Failed');
      await loadOrder();
      setShowPaymentModal(false); setPaymentAmount(''); setPaymentNote('');
      showToast('Payment recorded successfully!');
    } catch (err) { showToast('Could not record payment.'); } finally { setRecordingPayment(false); }
  };

  const handleUpdateStatus = async () => {
    if (!selectedStatus || selectedStatus === order.current_status) return;
    setUpdatingStatus(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      await supabase.from('orders').update({ current_status: selectedStatus }).eq('id', orderId);
      
      // O09 Log Update
      await supabase.from('business_activity_logs').insert({ 
        business_id: businessId, 
        performed_by: session.user.id, 
        action: 'status_updated', 
        details: { order_id: orderId, new_status: selectedStatus } 
      });

      await loadOrder();
      setShowStatusModal(false); setSelectedStatus(null);
      showToast(`Status updated to ${selectedStatus}`);
    } catch (err) { showToast('Could not update status.'); } finally { setUpdatingStatus(false); }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();

      await supabase.from('orders').update({ 
        title: editForm.title, price: parseFloat(editForm.price) || 0, due_date: editForm.due_date || null 
      }).eq('id', orderId);

      // O09 Log Update
      await supabase.from('business_activity_logs').insert({ 
        business_id: businessId, 
        performed_by: session.user.id, 
        action: 'order_updated', 
        details: { order_id: orderId, title: editForm.title } 
      });

      await loadOrder();
      setShowEditModal(false);
      showToast('Order updated successfully');
    } catch (err) { showToast('Could not update order.'); } finally { setEditing(false); }
  };

  const saveNotes = async () => {
    setSavingNotes(true);
    try {
      await supabase.from('orders').update({ notes }).eq('id', orderId);
      showToast('Notes saved');
    } catch (err) { showToast('Could not save notes'); } finally { setSavingNotes(false); }
  };

  const openWhatsAppModal = () => {
    const current = STATUS_FLOW.find(s => s.value === order.current_status);
    setWhatsAppMessage(`Hi ${customerName}, there is an update on your order: ${current?.label || 'In progress'}.`);
    setIsWhatsAppModalOpen(true);
  };

  const handleSendWhatsApp = () => {
    if (!customer?.phone) return showToast('No phone number saved.');
    window.open(`https://wa.me/${customer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(whatsAppMessage)}`, '_blank');
    setIsWhatsAppModalOpen(false);
  };

  if (loading) return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
      <p className="text-[#081B3D] font-bold">Loading order...</p>
    </div>
  );

  if (error || !order) return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 text-center">
      <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
      <h2 className="text-xl font-extrabold text-[#081B3D] mb-2">Order not found</h2>
      <p className="text-gray-500 mb-6">{error}</p>
      <button onClick={loadOrder} className="bg-[#081B3D] text-white px-8 py-3 rounded-full font-bold">Try Again</button>
    </div>
  );

  return (
    <div className="px-5 pt-2 pb-32 max-w-lg mx-auto font-sans min-h-full">
      
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push(`/dashboard/${sector}/orders`)} className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100">
            <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
          </button>
          <div>
            <h1 className="text-[22px] font-extrabold text-[#081B3D] leading-tight">Order Details</h1>
            <p className="text-gray-500 text-[11px] font-bold uppercase tracking-wider">{order.id.slice(0,8).toUpperCase()} • {formatDate(order.created_at)}</p>
          </div>
        </div>
        
        <div className="relative" ref={menuRef}>
          <button onClick={() => setShowMenu(!showMenu)} className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100">
            <MoreVertical className="w-5 h-5 text-[#081B3D]" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-12 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 p-2 overflow-hidden animate-fade-in">
              <button onClick={() => { setShowMenu(false); setShowEditModal(true); }} className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-[#081B3D] hover:bg-gray-50 rounded-xl transition-colors">
                <Edit2 className="w-4 h-4" /> Edit Order
              </button>
              <button onClick={() => { setShowMenu(false); showToast('Duplicate feature coming soon'); }} className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-[#081B3D] hover:bg-gray-50 rounded-xl transition-colors">
                <Copy className="w-4 h-4" /> Duplicate
              </button>
              <div className="h-[1px] bg-gray-100 my-1"></div>
              <button onClick={() => { setShowMenu(false); showToast('Delete feature coming soon'); }} className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                <Trash2 className="w-4 h-4" /> Delete Order
              </button>
            </div>
          )}
        </div>
      </div>

      {/* HERO CARD */}
      <div className="relative bg-gradient-to-br from-[#0A1C3A] to-[#102a5c] rounded-[28px] p-6 shadow-[0_12px_40px_rgba(8,27,61,0.25)] overflow-hidden mb-6">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl translate-x-10 -translate-y-10 pointer-events-none"></div>
        
        <div className="relative z-10 flex justify-between items-start">
          <div>
            <p className="text-blue-200 text-[11px] font-bold uppercase tracking-wider mb-1">Total Order Value</p>
            <h2 className="text-white text-[32px] font-extrabold tracking-tight leading-none mb-5">{formatNaira(order.price)}</h2>
            
            <p className="text-blue-200 text-[11px] font-bold uppercase tracking-wider mb-1">Outstanding Balance</p>
            <h3 className="text-white text-[24px] font-extrabold tracking-tight leading-none">{formatNaira(balance)}</h3>
          </div>
          
          <div className="flex flex-col items-end gap-4">
            <div className="bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-white/10 text-white">
              <Clock className="w-3.5 h-3.5" />
              <span className="text-xs font-bold">{order.current_status}</span>
            </div>
            <div className="w-16 h-16 bg-gradient-to-br from-white/10 to-transparent rounded-2xl flex items-center justify-center border border-white/10 shadow-inner">
               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-white/40">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M14 3h7v7m0-7L10 14m11 7H3V3m12 11l-4 4m0 0l-4-4m4 4v7" />
               </svg>
            </div>
          </div>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="flex gap-3 mb-8">
        <button onClick={() => setShowPaymentModal(true)} disabled={balance <= 0} className="flex-1 bg-[#081B3D] text-white font-bold text-sm py-4 rounded-full flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-transform disabled:opacity-50">
          <Wallet className="w-4 h-4" /> Record Payment
        </button>
        <button onClick={openWhatsAppModal} className="flex-1 bg-white text-[#081B3D] border border-gray-200 font-bold text-sm py-4 rounded-full flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform">
          <MessageCircle className="w-4 h-4" /> Contact
        </button>
      </div>

      {/* CUSTOMER CARD */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-extrabold text-xl">
            {customerName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-[#081B3D] font-extrabold text-[16px]">{customerName}</h3>
            <p className="text-gray-500 text-xs font-semibold mt-0.5">{customer?.phone || 'No phone'}</p>
            <p className="text-gray-400 text-[11px] font-medium mt-0.5">{customer?.email || 'No email'}</p>
          </div>
        </div>
      </div>

      {/* TRACKING LINK CARD */}
      {order.tracking_token && (
        <div className="bg-gradient-to-br from-[#F5A623]/10 to-[#F5A623]/5 rounded-[24px] p-5 shadow-sm border border-[#F5A623]/30 mb-4 relative overflow-hidden">
          <div className="flex items-start justify-between mb-3 relative z-10">
            <div>
              <h3 className="text-[#081B3D] font-extrabold text-[15px] flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#F5A623]" /> Tracking Link
              </h3>
              <p className="text-gray-600 text-xs font-semibold mt-1">Share with your customer to track progress.</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-3 flex items-center justify-between border border-gray-100 mb-3 relative z-10 shadow-sm">
            <span className="text-[#081B3D] text-xs font-bold truncate pr-2">{trackingUrl}</span>
            <button onClick={copyTrackingLink} className="p-2 bg-gray-50 rounded-lg text-[#081B3D] hover:bg-gray-100 active:scale-95 transition-all">
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <div className="flex gap-2 relative z-10">
            <button onClick={copyTrackingLink} className="flex-1 bg-white text-[#081B3D] font-bold text-xs py-3 rounded-full border border-gray-200 active:scale-95 transition-transform">Copy Link</button>
            <button onClick={shareOnWhatsApp} className="flex-1 bg-[#25D366] text-white font-bold text-xs py-3 rounded-full shadow-md active:scale-95 transition-transform">Share on WhatsApp</button>
          </div>
        </div>
      )}

      {/* ORDER ITEMS */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-[#081B3D] font-extrabold text-[15px]">Order Items</h3>
          <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md text-[10px] font-extrabold">{order.quantity || 1} Item{order.quantity > 1 ? 's' : ''}</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-blue-50 rounded-xl flex items-center justify-center border border-blue-100 flex-shrink-0">
            <FileText className="w-8 h-8 text-blue-400" strokeWidth={1.5} />
          </div>
          <div className="flex-1">
            <h4 className="font-extrabold text-[#081B3D] text-[14px] leading-tight mb-1">{order.title}</h4>
            <p className="text-gray-500 text-xs font-semibold">Qty: {order.quantity || 1} • {order.category || 'Tailoring'}</p>
          </div>
          <span className="font-extrabold text-[#081B3D] text-[15px]">{formatNaira(order.price)}</span>
        </div>
      </div>

      {/* PAYMENT SUMMARY */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <h3 className="text-[#081B3D] font-extrabold text-[15px] flex items-center gap-2 mb-4">
          <Wallet className="w-4 h-4" /> Payment Summary
        </h3>
        <div className="flex justify-between items-center mb-2">
          <span className="text-gray-500 font-semibold text-sm">Order Total</span>
          <span className="text-[#081B3D] font-extrabold text-sm">{formatNaira(order.price)}</span>
        </div>
        <div className="flex justify-between items-center mb-3">
          <span className="text-gray-500 font-semibold text-sm">Amount Paid</span>
          <span className="text-green-600 font-extrabold text-sm">{formatNaira(order.amount_paid)}</span>
        </div>
        <div className="flex justify-between items-center bg-[#F8FAFC] p-3 rounded-xl border border-gray-100">
          <span className="text-[#081B3D] font-extrabold text-sm">Balance Due</span>
          <span className={`font-extrabold text-lg ${balance > 0 ? 'text-red-500' : 'text-green-600'}`}>{formatNaira(balance)}</span>
        </div>
      </div>

      {/* TIMELINE */}
<div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <h3 className="text-[#081B3D] font-extrabold text-[15px] flex items-center gap-2 mb-5">
          <Clock className="w-4 h-4" /> Order Progress
        </h3>
        <div className="flex flex-col gap-0 relative">
          {STATUS_FLOW.map((status, index) => {
            const isCompleted = index <= statusIndex;
            const isActive = index === statusIndex;
            const isLast = index === STATUS_FLOW.length - 1;
            return (
              <div key={status.value} className="flex gap-4 relative">
                {!isLast && <div className={`absolute left-[11px] top-6 bottom-0 w-[2px] ${isCompleted ? 'bg-green-500' : 'bg-gray-200'}`} />}
                <div className="relative z-10 flex flex-col items-center pt-1">
                  {isCompleted ? <CheckCircle2 className="w-6 h-6 text-green-500 bg-white" fill="white" /> : <Circle className="w-6 h-6 text-gray-300 bg-white" fill="white" />}
                </div>
                <div className={`pb-6 ${isLast ? 'pb-0' : ''}`}>
                  <h4 className={`font-extrabold text-[14px] ${isActive ? 'text-[#081B3D]' : isCompleted ? 'text-gray-700' : 'text-gray-400'}`}>{status.label}</h4>
                  {isActive && <p className="text-gray-500 text-xs font-medium mt-0.5">{formatDate(order.created_at)} • In progress</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* O09: ACTIVITY HISTORY */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <h3 className="text-[#081B3D] font-extrabold text-[15px] flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4" /> Activity History
        </h3>
        {activityLogs.length === 0 ? (
          <p className="text-gray-400 text-sm font-medium">No recent activity.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {activityLogs.map((log) => (
              <div key={log.id} className="flex gap-3">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="font-bold text-[#081B3D] text-sm capitalize">
                    {log.action.replace(/_/g, ' ')}
                  </p>
                  {log.details?.new_status && <p className="text-gray-500 text-xs font-medium">Status changed to {log.details.new_status}</p>}
                  {log.details?.amount && <p className="text-green-600 text-xs font-medium">Payment of {formatNaira(log.details.amount)}</p>}
                  <p className="text-gray-400 text-[10px] font-bold mt-0.5">{formatDateTime(log.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* NOTES */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-8">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-[#081B3D] font-extrabold text-[15px] flex items-center gap-2">
            <FileText className="w-4 h-4" /> Notes
          </h3>
          <button onClick={saveNotes} disabled={savingNotes} className="text-[#F5A623] font-bold text-xs bg-orange-50 px-3 py-1.5 rounded-full active:scale-95 transition-transform">
            {savingNotes ? 'Saving...' : 'Save'}
          </button>
        </div>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add fitting instructions, design details..." rows={3} className="w-full bg-[#F8FAFC] rounded-xl p-3 text-sm text-[#081B3D] font-medium border border-transparent focus:outline-none focus:border-[#081B3D] resize-none" />
      </div>

      {/* FIXED BOTTOM ACTION BAR */}
      <div className="fixed bottom-0 left-0 w-full bg-white/90 backdrop-blur-md border-t border-gray-100 p-4 pb-6 z-30 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] md:absolute md:bottom-0 md:border-none md:pb-4">
        <div className="max-w-lg mx-auto">
          <button onClick={() => setShowStatusModal(true)} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform">
            <Clock className="w-5 h-5" /> Update Order Status
          </button>
        </div>
      </div>

      {/* MODALS (Status, Payment, Edit, WhatsApp) */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Update Status</h2>
              <button onClick={() => setShowStatusModal(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex flex-col gap-2 mb-6 max-h-[40vh] overflow-y-auto">
              {STATUS_FLOW.map((status) => {
                const isCurrent = order.current_status === status.value;
                return (
                  <button key={status.value} onClick={() => setSelectedStatus(status.value)} disabled={isCurrent} className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${selectedStatus === status.value ? 'border-[#081B3D] bg-blue-50' : 'border-gray-100 bg-white'} ${isCurrent ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    <span className="font-bold text-[#081B3D] text-[15px]">{status.label}</span>
                    {selectedStatus === status.value && <CheckCircle2 className="w-5 h-5 text-[#081B3D]" />}
                    {isCurrent && <span className="text-[10px] font-extrabold text-green-600 bg-green-100 px-2 py-1 rounded-md uppercase">Current</span>}
                  </button>
                );
              })}
            </div>
            <button onClick={handleUpdateStatus} disabled={!selectedStatus || updatingStatus} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50">
              {updatingStatus ? 'Updating...' : 'Confirm Update'}
            </button>
          </div>
        </div>
      )}

      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4 pb-4 sm:items-center sm:p-0">
          <form onSubmit={handleRecordPayment} className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Record Payment</h2>
              <button type="button" onClick={() => setShowPaymentModal(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            <div className="bg-[#F8FAFC] rounded-xl p-4 flex justify-between items-center mb-4">
              <span className="text-gray-500 font-semibold text-sm">Balance Due</span>
              <span className="text-[#081B3D] font-extrabold text-lg">{formatNaira(balance)}</span>
            </div>
            <label className="block text-sm font-bold text-[#081B3D] mb-2">Amount Received</label>
            <div className="relative mb-4">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-500">₦</span>
              <input type="number" min="1" max={balance} value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} required className="w-full pl-8 pr-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-bold focus:outline-none focus:bg-white focus:border-[#081B3D] focus:ring-2 focus:ring-[#081B3D]/10 transition-all" placeholder="0.00" />
            </div>
            <label className="block text-sm font-bold text-[#081B3D] mb-2">Note (Optional)</label>
            <input type="text" value={paymentNote} onChange={e => setPaymentNote(e.target.value)} placeholder="e.g. Cash, Transfer" className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] focus:ring-2 focus:ring-[#081B3D]/10 transition-all mb-6" />
            <button type="submit" disabled={recordingPayment} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50">
              {recordingPayment ? 'Saving...' : 'Save Payment'}
            </button>
          </form>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4 pb-4 sm:items-center sm:p-0">
          <form onSubmit={handleEditSubmit} className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">Edit Order</h2>
              <button type="button" onClick={() => setShowEditModal(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            <label className="block text-sm font-bold text-[#081B3D] mb-2">Order Name</label>
            <input type="text" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} required className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all mb-4" />
            <label className="block text-sm font-bold text-[#081B3D] mb-2">Total Price</label>
            <div className="relative mb-4">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-500">₦</span>
              <input type="number" value={editForm.price} onChange={e => setEditForm({...editForm, price: e.target.value})} required className="w-full pl-8 pr-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-bold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
            </div>
            <label className="block text-sm font-bold text-[#081B3D] mb-2">Due Date</label>
            <input type="date" value={editForm.due_date} onChange={e => setEditForm({...editForm, due_date: e.target.value})} className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all mb-6" />
            <button type="submit" disabled={editing} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50">
              {editing ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {isWhatsAppModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-extrabold text-[#081B3D]">WhatsApp Update</h2>
              <button onClick={() => setIsWhatsAppModalOpen(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-gray-500 text-sm font-medium mb-4">Send an update to {customerName}.</p>
            {!isEditingMessage ? (
              <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-gray-100 mb-2 text-sm text-[#081B3D] font-medium leading-relaxed">{whatsAppMessage}</div>
            ) : (
              <textarea value={whatsAppMessage} onChange={e => setWhatsAppMessage(e.target.value)} rows={4} className="w-full px-4 py-4 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-medium focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all mb-2" />
            )}
            <button onClick={() => setIsEditingMessage(!isEditingMessage)} className="text-[#F5A623] font-bold text-xs mb-6 block text-right w-full">{isEditingMessage ? 'Cancel Edit' : 'Edit Message'}</button>
            <button onClick={handleSendWhatsApp} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform flex items-center justify-center gap-2">
              <Send className="w-5 h-5" /> Send WhatsApp
            </button>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 bg-[#081B3D] text-white px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 animate-fade-in flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-400" /> {toastMessage}
        </div>
      )}

    </div>
  );
}
