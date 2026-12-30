'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../../lib/supabaseClient';
import { MeasurementForm } from '../../../../../components/MeasurementForm';
import { 
  ArrowLeft, Search, CheckCircle, ChevronDown, Plus, X, Loader2, AlertCircle
} from 'lucide-react';

const STEPS = [
  { id: 1, label: 'Customer' },
  { id: 2, label: 'Garment' },
  { id: 3, label: 'Measurements' },
  { id: 4, label: 'Payment' },
  { id: 5, label: 'Review' },
];

const INITIAL_FORM = {
  customer_id: '', customer_name: '', customer_phone: '', customer_email: '',
  title: '', category: '', quantity: '1', fabric: '', notes: '', measurements: {},
  delivery_date: '', fitting_date: '', event_date: '', price: '', amount_paid: '',
};

const CATEGORIES = ['Senator', 'Agbada', 'Kaftan', 'Native wear', 'Suit', 'Dress', 'Skirt', 'Trousers', 'Shirt', 'Other'];

export default function NewOrderWizard() {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [businessId, setBusinessId] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [createdOrderId, setCreatedOrderId] = useState(null); // For Success Screen
  
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(INITIAL_FORM);
  
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [isSelectingCustomer, setIsSelectingCustomer] = useState(true);
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [savingCustomer, setSavingCustomer] = useState(false);

  const [alertConfig, setAlertConfig] = useState({ isOpen: false, title: '', message: '', type: 'error' });
  const [limitError, setLimitError] = useState(null);
  const showAlert = (title, message, type = 'error') => setAlertConfig({ isOpen: true, title, message, type });

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.replace('/login'); return; }

      const { data: business } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
      if (!business) { router.replace('/setup'); return; }
      setBusinessId(business.id);

      const { data: custData } = await supabase
        .from('customers')
        .select('id, name, first_name, last_name, phone, email, measurements')
        .eq('business_id', business.id)
        .order('created_at', { ascending: false });
      
      setCustomers((custData || []).map(c => ({
        ...c, name: c.name || [c.first_name, c.last_name].filter(Boolean).join(' ')
      })));
      setLoading(false);
    };
    init();
  }, [router]);

  const selectedCustomer = useMemo(() => customers.find(c => c.id === formData.customer_id), [customers, formData.customer_id]);
  const filteredCustomers = useMemo(() => {
    const q = customerSearch.toLowerCase();
    return customers.filter(c => c.name?.toLowerCase().includes(q) || c.phone?.includes(q));
  }, [customers, customerSearch]);

  const remainingBalance = Math.max((Number(formData.price) || 0) - (Number(formData.amount_paid) || 0), 0);
  const updateField = (name, value) => setFormData(prev => ({ ...prev, [name]: value }));

  const handleCustomerSelect = (customer) => {
    setFormData(prev => ({
      ...prev,
      customer_id: customer.id, customer_name: customer.name, customer_phone: customer.phone || '', customer_email: customer.email || '', measurements: customer.measurements || {} 
    }));
    setIsSelectingCustomer(false);
    setCustomerSearch('');
  };

  const handleQuickAddCustomer = async () => {
    if (!newCustName.trim() || !newCustPhone.trim()) return showAlert('Error', 'Name and phone number are required.');
    setSavingCustomer(true);
    try {
      const names = newCustName.trim().split(/\s+/);
      const firstName = names.shift() || '';
      const lastName = names.join(' ') || firstName;

      const { data: newCustomer, error } = await supabase
        .from('customers')
        .insert({ business_id: businessId, first_name: firstName, last_name: lastName, name: newCustName.trim(), phone: newCustPhone.trim() })
        .select('*').single();
      
      if (error) throw error;
      const formatted = { ...newCustomer, name: newCustomer.name || newCustName.trim() };
      setCustomers(prev => [formatted, ...prev]);
      handleCustomerSelect(formatted);
      setNewCustName(''); setNewCustPhone(''); setIsCreatingCustomer(false);
    } catch (err) {
      showAlert('Error', 'Failed to create customer.');
    } finally {
      setSavingCustomer(false);
    }
  };

  const validateStep = () => {
    if (step === 1 && !formData.customer_id) return showAlert('Missing Customer', 'Please select a customer to continue.'), false;
    if (step === 2 && (!formData.title.trim() || !formData.category)) return showAlert('Missing Details', 'Please enter the garment name and category.'), false;
    if (step === 4) {
      if (!Number(formData.price) || Number(formData.price) <= 0) return showAlert('Invalid Price', 'Please enter a valid total price.'), false;
      if (Number(formData.amount_paid) > Number(formData.price)) return showAlert('Invalid Deposit', 'Deposit cannot exceed the total price.'), false;
    }
    return true;
  };

  const handleNext = () => { if (validateStep()) setStep(prev => Math.min(prev + 1, 5)); };
  const handleBack = () => {
    if (step === 1 && !isSelectingCustomer) { setIsSelectingCustomer(true); return; }
    if (step === 1 && isCreatingCustomer) { setIsCreatingCustomer(false); return; }
    setStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setSaving(true);
    try {
      if (formData.customer_id && Object.keys(formData.measurements).length > 0) {
        await supabase.from('customers').update({ measurements: formData.measurements }).eq('id', formData.customer_id);
      }

      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          business_id: businessId,
          customer_id: formData.customer_id,
          title: formData.title.trim(),
          price: Number(formData.price) || 0,
          amount_paid: Number(formData.amount_paid) || 0,
          current_status: 'Order placed',
          due_date: formData.delivery_date || null,
          category: formData.category,
          quantity: Number(formData.quantity) || 1,
          fabric: formData.fabric.trim() || null,
          fitting_date: formData.fitting_date || null,
          event_date: formData.event_date || null,
          measurements: formData.measurements || {},
          notes: formData.notes.trim() || null,
        })
      });

      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (result.code === 'LIMIT_REACHED') {
          setLimitError({
            message: result.error || 'You have reached your plan limit.',
            plan: result.plan,
            limit: result.limit,
            resource: result.resource || 'orders',
          });
          return;
        }
        throw new Error(result.error || 'Failed to create order.');
      }

      setCreatedOrderId(result.order.id);
      setStep(6);

    } catch (err) {
      showAlert('Error', err.message || 'Failed to create order.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
      <p className="text-[#081B3D] font-bold text-sm">Loading wizard...</p>
    </div>
  );

  // O10: ORDER CONFIRMATION SCREEN
  if (step === 6 && createdOrderId) {
    return (
      <div className="flex flex-col min-h-[calc(100dvh-80px)] w-full max-w-lg mx-auto bg-white items-center justify-center px-6 animate-fade-in">
        <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mb-6 shadow-sm border border-green-100">
          <CheckCircle className="w-12 h-12 text-green-500" strokeWidth={3} />
        </div>
        <h1 className="text-[28px] font-extrabold text-[#081B3D] text-center mb-2">Order Created!</h1>
        <p className="text-gray-500 font-medium text-center mb-10 px-4">
          The order for <span className="font-bold text-[#081B3D]">{formData.customer_name}</span> has been successfully saved.
        </p>
        
        <button 
          onClick={() => router.push(`/dashboard/${sector}/orders/view?id=${createdOrderId}`)} 
          className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform mb-4"
        >
          View Order Details
        </button>
        <button 
          onClick={() => router.push(`/dashboard/${sector}/orders`)} 
          className="w-full bg-gray-100 text-[#081B3D] font-bold text-lg py-4 rounded-full active:scale-[0.98] transition-transform"
        >
          Back to Orders List
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[calc(100dvh-80px)] w-full max-w-lg mx-auto bg-[#F8FAFC]">
      
      {/* HEADER & PROGRESS */}
      <div className="px-5 pt-4 pb-2 bg-white rounded-b-[32px] shadow-sm z-10 relative mb-6">
        <div className="flex justify-between items-center mb-4">
          <button onClick={() => router.push(`/dashboard/${sector}/orders`)} className="flex items-center gap-1.5 text-gray-500 font-bold text-sm hover:text-[#081B3D]">
            <ArrowLeft className="w-4 h-4" /> Cancel
          </button>
          <span className="text-xs font-bold text-[#081B3D]">Step {step} of 5</span>
        </div>
        
        <div className="flex gap-1.5 mb-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= step ? 'bg-[#F5A623]' : 'bg-gray-100'}`} />
          ))}
        </div>
        <p className="text-[#081B3D] font-extrabold text-[15px]">{STEPS[step - 1].label}</p>
      </div>

      {/* CONTENT */}
      <div className="flex-1 px-5 pb-24 overflow-y-auto">
        
        {/* STEP 1: CUSTOMER */}
        {step === 1 && (
          <div className="animate-fade-in">
            {!isSelectingCustomer && !isCreatingCustomer && selectedCustomer ? (
              <>
                <h2 className="text-[24px] font-extrabold text-[#081B3D] leading-tight mb-2">Customer Selected</h2>
                <p className="text-gray-500 text-sm font-medium mb-6">This order will be created for this customer.</p>
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#081B3D] flex items-center justify-center text-white font-bold text-lg">
                    {formData.customer_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-extrabold text-[#081B3D] text-[15px]">{formData.customer_name}</h3>
                    <p className="text-gray-500 text-xs font-medium">{formData.customer_phone || 'No phone'}</p>
                  </div>
                  <button onClick={() => setIsSelectingCustomer(true)} className="text-[#F5A623] font-bold text-xs bg-orange-50 px-3 py-1.5 rounded-full">Change</button>
                </div>
              </>
            ) : isCreatingCustomer ? (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <button onClick={() => setIsCreatingCustomer(false)} className="text-gray-500 hover:text-[#081B3D]"><ArrowLeft className="w-5 h-5" /></button>
                  <h2 className="text-[24px] font-extrabold text-[#081B3D] leading-tight">New Customer</h2>
                </div>
                <p className="text-gray-500 text-sm font-medium mb-6">Add basic details now.</p>
                
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="block text-sm font-bold text-[#081B3D] mb-2">Full Name *</label>
                    <input type="text" value={newCustName} onChange={e => setNewCustName(e.target.value)} placeholder="Enter customer's full name" className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#081B3D] mb-2">Phone Number *</label>
                    <input type="tel" value={newCustPhone} onChange={e => setNewCustPhone(e.target.value)} placeholder="Enter phone number" className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
                  </div>
                  <button onClick={handleQuickAddCustomer} disabled={savingCustomer} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full mt-2 shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50">
                    {savingCustomer ? 'Saving...' : 'Save & Select'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-[24px] font-extrabold text-[#081B3D] leading-tight mb-2">Who is this order for?</h2>
                <p className="text-gray-500 text-sm font-medium mb-6">Select an existing customer or add a new one.</p>
                
                <div className="relative mb-4">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input type="text" placeholder="Search by name or phone" value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
                </div>

                <div className="flex flex-col gap-3 mb-6">
                  {filteredCustomers.map(c => (
                    <div key={c.id} onClick={() => handleCustomerSelect(c)} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 cursor-pointer active:scale-[0.98] transition-transform">
                      <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                        {c.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-[#081B3D] text-sm">{c.name}</h4>
                        <p className="text-gray-500 text-xs font-medium">{c.phone || 'No phone'}</p>
                      </div>
                    </div>
                  ))}
                  {filteredCustomers.length === 0 && <p className="text-center text-gray-400 text-sm py-4">No customers found.</p>}
                </div>

                <button onClick={() => setIsCreatingCustomer(true)} className="w-full bg-white text-[#081B3D] border-2 border-dashed border-gray-200 font-bold text-[15px] py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors">
                  <Plus className="w-5 h-5" /> Create New Customer
                </button>
              </>
            )}
          </div>
        )}

        {/* STEP 2: GARMENT */}
        {step === 2 && (
          <div className="animate-fade-in flex flex-col gap-5">
            <div>
              <h2 className="text-[24px] font-extrabold text-[#081B3D] leading-tight mb-2">Garment Details</h2>
              <p className="text-gray-500 text-sm font-medium mb-6">What are you making for {formData.customer_name}?</p>
            </div>
            <div>
              <label className="block text-sm font-bold text-[#081B3D] mb-2">Order Name *</label>
              <input type="text" value={formData.title} onChange={e => updateField('title', e.target.value)} placeholder="Enter a name for this order" className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#081B3D] mb-2">Garment Category *</label>
              <div className="relative">
                <button onClick={() => setShowCategoryMenu(!showCategoryMenu)} className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold flex items-center justify-between shadow-sm">
                  <span className={formData.category ? 'text-[#081B3D]' : 'text-gray-400'}>{formData.category || 'Select a category'}</span>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showCategoryMenu ? 'rotate-180' : ''}`} />
                </button>
                {showCategoryMenu && (
                  <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 max-h-60 overflow-y-auto p-2">
                    {CATEGORIES.map(cat => (
                      <button key={cat} onClick={() => { updateField('category', cat); setShowCategoryMenu(false); }} className="w-full text-left px-4 py-3 rounded-xl hover:bg-gray-50 font-semibold text-sm text-[#081B3D]">
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Quantity</label>
                <input type="number" value={formData.quantity} onChange={e => updateField('quantity', e.target.value)} min="1" className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Fabric</label>
                <input type="text" value={formData.fabric} onChange={e => updateField('fabric', e.target.value)} placeholder="Enter fabric type" className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-[#081B3D] mb-2">Design Notes</label>
              <textarea value={formData.notes} onChange={e => updateField('notes', e.target.value)} placeholder="Enter style, embroidery, or special instructions" rows={3} className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all resize-none" />
            </div>
          </div>
        )}

        {/* STEP 3: MEASUREMENTS */}
 {step === 3 && (
          <div className="animate-fade-in">
            <h2 className="text-[24px] font-extrabold text-[#081B3D] leading-tight mb-2">Measurements</h2>
            <p className="text-gray-500 text-sm font-medium mb-6">Enter the sizing details for this order.</p>
            {selectedCustomer?.measurements && Object.keys(selectedCustomer.measurements).length > 0 && (
              <button onClick={() => updateField('measurements', { ...selectedCustomer.measurements })} className="w-full bg-blue-50 border border-blue-100 p-4 rounded-2xl flex items-center gap-3 mb-6 hover:bg-blue-100 transition-colors">
                <CheckCircle className="w-5 h-5 text-blue-600" />
                <div className="text-left">
                  <span className="block font-bold text-[#081B3D] text-sm">Import Saved Measurements</span>
                  <span className="block text-xs text-gray-500">Use {formData.customer_name}'s profile</span>
                </div>
              </button>
            )}
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100">
              <MeasurementForm measurements={formData.measurements} onChange={(updated) => updateField('measurements', updated)} showNotes={false} label="" />
            </div>
          </div>
        )}

        {/* STEP 4: PAYMENT */}
        {step === 4 && (
          <div className="animate-fade-in flex flex-col gap-5">
            <div>
              <h2 className="text-[24px] font-extrabold text-[#081B3D] leading-tight mb-2">Dates & Payment</h2>
              <p className="text-gray-500 text-sm font-medium mb-6">Set the deadlines and agree the financials.</p>
            </div>
            <div>
              <label className="block text-sm font-bold text-[#081B3D] mb-2">Delivery Date</label>
              <input type="date" value={formData.delivery_date} onChange={e => updateField('delivery_date', e.target.value)} className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Total Price (₦) *</label>
                <input type="number" value={formData.price} onChange={e => updateField('price', e.target.value)} placeholder="0.00" className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Deposit Paid (₦)</label>
                <input type="number" value={formData.amount_paid} onChange={e => updateField('amount_paid', e.target.value)} placeholder="0.00" className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" />
              </div>
            </div>
            <div className="bg-[#081B3D] rounded-2xl p-5 flex justify-between items-center shadow-lg">
              <span className="text-white text-sm font-bold">Balance Due</span>
              <strong className="text-white text-xl font-extrabold">₦{remainingBalance.toLocaleString('en-NG')}</strong>
            </div>
          </div>
        )}

        {/* STEP 5: REVIEW */}
        {step === 5 && (
          <div className="animate-fade-in">
            <h2 className="text-[24px] font-extrabold text-[#081B3D] leading-tight mb-2">Review Order</h2>
            <p className="text-gray-500 text-sm font-medium mb-6">Confirm the details before creating.</p>
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#081B3D] flex items-center justify-center text-white font-bold">
                  {formData.customer_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-extrabold text-[#081B3D] text-sm">{formData.customer_name}</h3>
                  <p className="text-gray-500 text-xs font-medium">{formData.customer_phone || 'No phone'}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-y-4 text-sm">
                <div><span className="text-gray-400 text-xs font-bold uppercase block mb-1">Garment</span><strong className="text-[#081B3D]">{formData.title}</strong></div>
                <div><span className="text-gray-400 text-xs font-bold uppercase block mb-1">Category</span><strong className="text-[#081B3D]">{formData.category}</strong></div>
                <div><span className="text-gray-400 text-xs font-bold uppercase block mb-1">Delivery</span><strong className="text-[#081B3D]">{formData.delivery_date || 'Not set'}</strong></div>
                <div><span className="text-gray-400 text-xs font-bold uppercase block mb-1">Quantity</span><strong className="text-[#081B3D]">{formData.quantity}</strong></div>
              </div>
              <div className="mt-6 pt-4 border-t border-gray-100 flex flex-col gap-2">
                <div className="flex justify-between items-center"><span className="text-gray-500 text-sm font-medium">Total Price</span><strong className="text-[#081B3D]">₦{Number(formData.price).toLocaleString('en-NG')}</strong></div>
                <div className="flex justify-between items-center"><span className="text-gray-500 text-sm font-medium">Deposit</span><strong className="text-[#081B3D]">₦{Number(formData.amount_paid || 0).toLocaleString('en-NG')}</strong></div>
                <div className="flex justify-between items-center mt-2 pt-2 border-t border-dashed border-gray-200"><span className="text-[#081B3D] font-extrabold">Balance Due</span><strong className="text-red-500 text-lg font-extrabold">₦{remainingBalance.toLocaleString('en-NG')}</strong></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FIXED BOTTOM NAVIGATION */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 p-4 pb-6 z-30 md:absolute md:bottom-0 md:border-none md:pb-4 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        <div className="max-w-lg mx-auto flex gap-3">
          {(step > 1 || !isSelectingCustomer) && (
            <button onClick={handleBack} className="flex-1 bg-gray-100 text-[#081B3D] font-bold text-lg py-4 rounded-full active:scale-[0.98] transition-transform">Back</button>
          )}
          {step < 5 ? (
            <button onClick={handleNext} className="flex-[2] bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform">Continue</button>
          ) : (
            <button onClick={handleSubmit} disabled={saving} className="flex-[2] bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Order'}
            </button>
          )}
        </div>
      </div>

      {/* CUSTOM NATIVE ALERT */}
      {/* Plan Limit Reached Modal */}
      {limitError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 animate-slide-up">
            <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center mb-4 mx-auto">
              <AlertCircle className="w-8 h-8 text-[#F5A623]" />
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

      {alertConfig.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 flex flex-col items-center text-center animate-scale-in">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${alertConfig.type === 'error' ? 'bg-red-50' : 'bg-green-50'}`}>
              <AlertCircle className={`w-8 h-8 ${alertConfig.type === 'error' ? 'text-red-500' : 'text-green-500'}`} />
            </div>
            <h3 className="text-xl font-extrabold text-[#081B3D] mb-2">{alertConfig.title}</h3>
            <p className="text-gray-500 text-sm mb-6">{alertConfig.message}</p>
            <button onClick={() => setAlertConfig(prev => ({ ...prev, isOpen: false }))} className="w-full bg-[#081B3D] text-white font-bold py-3 rounded-full active:scale-95 transition-transform">Okay</button>
          </div>
        </div>
      )}

    </div>
  );
}
