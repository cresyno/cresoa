'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { 
  ArrowRight, ArrowLeft, Store, ShoppingBag, Globe, Check, 
  ClipboardList, Wallet, Users, Box, Settings, Pencil, MapPin, ChevronDown, X, Loader2, AlertCircle, ShieldCheck, Zap, Headphones, Scissors
} from 'lucide-react';

const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", 
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", 
  "FCT - Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", 
  "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", 
  "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"
];

const FEATURES = [
  { id: 'orders', title: 'Orders & job tracking', desc: 'Track orders and jobs.', icon: ClipboardList },
  { id: 'payments', title: 'Payments & balances', desc: 'Track payments and dues.', icon: Wallet },
  { id: 'customers', title: 'Customer management', desc: 'Keep your customers organized.', icon: Users },
  { id: 'inventory', title: 'Inventory & materials', desc: 'Manage stock and supplies.', icon: Box },
  { id: 'production', title: 'Production tracking', desc: 'Track work stages.', icon: Settings },
  { id: 'online_store', title: 'Online store / website', desc: 'Sell online and reach more customers.', icon: Globe },
];

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  
  const [showStateModal, setShowStateModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState({
    businessName: '',
industry: 'fashion',
    description: '',
    salesType: 'online_offline', 
    state: '',
    city: '',
    features: ['orders', 'payments', 'customers', 'inventory', 'production', 'online_store']
  });

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/login');
      } else {
        setIsAuthorized(true);
      }
    };
    checkSession();
  }, [router]);

  const handleNext = () => setStep((prev) => prev + 1);
  const handleBack = () => setStep((prev) => prev - 1);

  const toggleFeature = (id) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.includes(id) 
        ? prev.features.filter(f => f !== id)
        : [...prev.features, id]
    }));
  };

  const isLocationValid = formData.state !== '' && formData.city.trim() !== '';

  const handleSubmit = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Session expired. Please log in again.");

      const res = await fetch('/api/create-business', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}` 
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create business');
      setStep(6);
    } catch (err) {
      setErrorMessage(err.message); 
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthorized) return null;

  // --- PREMIUM HEADER (6 Segments) ---
  const renderHeader = () => (
    <div className="flex items-center justify-between px-6 pt-14 pb-6 bg-white z-20 relative">
      <button onClick={handleBack} className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
        <ArrowLeft className="w-6 h-6 text-[#081B3D]" strokeWidth={2.5} />
      </button>
      
      <div className="flex gap-2 flex-1 mx-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= step ? 'bg-[#F5A623]' : 'bg-gray-200'}`} />
        ))}
      </div>
      
      <span className="text-sm font-bold text-[#081B3D]">{step} of 6</span>
    </div>
  );

  // --- SCREEN 0: INTRO ---
  if (step === 0) {
    return (
      <div className="relative flex flex-col min-h-[100dvh] w-full bg-white overflow-hidden font-sans pt-12 px-6">
        
        {/* Top Bar */}
        <div className="w-full flex justify-between items-center mb-6 z-10">
          <div className="flex items-center gap-2">
            <img src="/favicon.png" alt="Cresoa" className="w-9 h-9 object-contain" />
            <span className="text-[#081B3D] font-bold text-xl tracking-tight">Cresoa</span>
          </div>
          <button onClick={() => router.push('/dashboard')} className="text-gray-500 font-semibold text-sm hover:text-[#081B3D] transition-colors">Skip</button>
        </div>

        <div className="text-left w-full z-10">
          <h1 className="text-[34px] leading-[1.1] font-extrabold text-[#081B3D] mb-3 tracking-tight">
            Let's set up<br />your business
          </h1>
          <p className="text-gray-500 text-[15px] leading-relaxed mb-6 font-medium pr-4">
            A few quick steps to help you manage your business, customers and growth.
          </p>
        </div>

        <div className="flex-1 flex items-center justify-center z-10 mb-6">
          <img src="/images/setup-storefront.png" alt="Setup" className="w-full max-w-[280px] object-contain drop-shadow-2xl" />
        </div>

        {/* 3 Feature Badges */}
        <div className="flex justify-between gap-2 w-full z-10 mb-8">
          <div className="flex flex-col items-center justify-center bg-white px-3 py-3 rounded-2xl shadow-sm border border-gray-100 flex-1">
            <ShieldCheck className="w-5 h-5 text-green-500 mb-1.5" />
            <span className="text-[10px] font-bold text-gray-700 text-center leading-tight">Secure<br/>& Reliable</span>
          </div>
          <div className="flex flex-col items-center justify-center bg-white px-3 py-3 rounded-2xl shadow-sm border border-gray-100 flex-1">
            <Zap className="w-5 h-5 text-[#F5A623] mb-1.5" />
            <span className="text-[10px] font-bold text-gray-700 text-center leading-tight">Fast<br/>Setup</span>
          </div>
          <div className="flex flex-col items-center justify-center bg-white px-3 py-3 rounded-2xl shadow-sm border border-gray-100 flex-1">
            <Headphones className="w-5 h-5 text-blue-600 mb-1.5" />
            <span className="text-[10px] font-bold text-gray-700 text-center leading-tight">24/7<br/>Support</span>
          </div>
        </div>

        <button onClick={handleNext} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-transform mb-8 z-10">
          Set up my business <ArrowRight size={20} strokeWidth={2.5} />
        </button>

        <img src="/images/wave-bg.png" alt="Wave" className="absolute bottom-0 left-0 w-full object-cover z-0 pointer-events-none" />
      </div>
    );
  }

  // --- SCREEN 6: SUCCESS ---
  if (step === 6) {
    return (
      <div className="relative flex flex-col min-h-[100dvh] w-full bg-white overflow-hidden font-sans pt-12 px-6">
        <div className="flex-1 flex flex-col items-center z-10">
          <img src="/images/setup-success.png" alt="Success" className="w-[180px] object-contain mb-4 animate-bounce-slow" />
          
          <h1 className="text-[32px] leading-[1.1] font-extrabold text-[#081B3D] mb-2 text-center tracking-tight">
            You're ready to grow!
          </h1>
          <p className="text-gray-500 text-[15px] leading-relaxed mb-8 text-center font-medium px-4">
            {formData.businessName || 'Your business'}'s workspace is ready. Let's get your first task done.
          </p>

          <div className="w-full flex flex-col gap-3 mb-6">
            <h3 className="font-bold text-[#081B3D] text-left mb-1 text-[17px]">What would you like to do first?</h3>
            
            <button onClick={() => router.push('/dashboard/orders')} className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:bg-gray-50 transition-colors text-left group">
              <div className="w-10 h-10 bg-yellow-50 rounded-full flex items-center justify-center flex-shrink-0 border border-yellow-100">
                <ClipboardList className="w-5 h-5 text-[#F5A623]" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-[#081B3D] text-[15px]">Record your first order</h4>
                <p className="text-xs text-gray-500 font-medium mt-0.5">Start managing customer jobs.</p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#081B3D]" />
            </button>

            <button onClick={() => router.push('/dashboard/inventory')} className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:bg-gray-50 transition-colors text-left group">
              <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center flex-shrink-0 border border-green-100">
                <Box className="w-5 h-5 text-green-600" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-[#081B3D] text-[15px]">Add your first product</h4>
                <p className="text-xs text-gray-500 font-medium mt-0.5">Create your catalog.</p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#081B3D]" />
            </button>

            <button onClick={() => router.push('/dashboard/customers')} className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:bg-gray-50 transition-colors text-left group">
              <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0 border border-blue-100">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-[#081B3D] text-[15px]">Add a customer</h4>
                <p className="text-xs text-gray-500 font-medium mt-0.5">Keep customer details.</p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#081B3D]" />
            </button>
          </div>
        </div>

        <button onClick={() => router.push('/dashboard')} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full flex items-center justify-center shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-transform mb-8 z-10">
          Go to my dashboard
        </button>

        <img src="/images/wave-bg.png" alt="Wave" className="absolute bottom-0 left-0 w-full object-cover z-0 pointer-events-none" />
      </div>
    );
  }

  // --- MAIN WRAPPER FOR FORM SCREENS (1-5) ---
  return (
    <div className="relative flex flex-col min-h-[100dvh] w-full bg-white overflow-hidden font-sans">
      {renderHeader()}

      <div className="flex-1 px-6 z-10 relative overflow-y-auto pb-24">
        
        {/* SCREEN 1: BUSINESS BASICS */}
        {step === 1 && (
          <div className="animate-fade-in">
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-[#081B3D] mb-2 tracking-tight">Tell us about<br />your business</h1>
            <p className="text-gray-500 text-[15px] mb-8 font-medium">Help us understand your business better.</p>

            <div className="flex flex-col gap-6">
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Business name <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={formData.businessName} 
                    onChange={(e) => setFormData({...formData, businessName: e.target.value})} 

placeholder="Enter your business name" 
                    className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] placeholder:text-gray-400 font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" 
                  />
                  {formData.businessName.trim().length > 0 && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <Check className="w-4 h-4 text-white" strokeWidth={3} />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Industry <span className="text-red-500">*</span></label>
                <div className="relative flex items-center w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 shadow-sm">
                  <Scissors className="w-5 h-5 text-[#081B3D] mr-3" />
                  <span className="text-[#081B3D] font-semibold flex-1">Fashion & tailoring</span>
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Business description <span className="text-gray-400 font-medium">(optional)</span></label>
                <textarea 
                  value={formData.description} 
                  onChange={(e) => setFormData({...formData, description: e.target.value})} 
placeholder="Briefly describe your business and what you offer" 
                  rows={3} 
                  className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] placeholder:text-gray-400 font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all resize-none" 
                />
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 2: HOW DO YOU SELL */}
        {step === 2 && (
          <div className="animate-fade-in">
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-[#081B3D] mb-2 tracking-tight">How do you sell?</h1>
            <p className="text-gray-500 text-[15px] mb-8 font-medium">Choose the option that best describes your business.</p>

            <div className="flex flex-col gap-4">
              {[
                { id: 'physical', title: 'Physical business', desc: 'Manage in-person sales and customers.', icon: Store },
                { id: 'online_offline', title: 'Online + offline', desc: 'Sell in-store and online.', icon: ShoppingBag },
                { id: 'online', title: 'Online business', desc: 'Manage digital orders and an online storefront.', icon: Globe }
              ].map((option) => (
                <button 
                  key={option.id}
                  onClick={() => setFormData({...formData, salesType: option.id})} 
                  className={`flex items-center gap-5 p-5 rounded-3xl border-2 transition-all text-left ${
                    formData.salesType === option.id 
                      ? 'border-[#F5A623] bg-[#F5A623]/10 shadow-sm' 
                      : 'border-gray-200 bg-white shadow-sm'
                  }`}
                >
                  <option.icon className={`w-8 h-8 flex-shrink-0 ${formData.salesType === option.id ? 'text-[#081B3D]' : 'text-[#081B3D]'}`} strokeWidth={1.5} />
                  
                  <div className="flex-1">
                    <h3 className={`font-extrabold text-[16px] ${formData.salesType === option.id ? 'text-[#081B3D]' : 'text-[#081B3D]'}`}>{option.title}</h3>
                    <p className={`text-[14px] font-medium leading-tight mt-1 ${formData.salesType === option.id ? 'text-[#F5A623]' : 'text-gray-500'}`}>{option.desc}</p>
                  </div>
                  
                  {formData.salesType === option.id && (
                    <div className="w-6 h-6 rounded-full bg-[#081B3D] flex items-center justify-center flex-shrink-0">
                      <Check className="w-4 h-4 text-[#F5A623]" strokeWidth={3} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SCREEN 3: LOCATION */}
        {step === 3 && (
          <div className="animate-fade-in">
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-[#081B3D] mb-2 tracking-tight">Set your business<br/>location</h1>
            <p className="text-gray-500 text-[15px] mb-8 font-medium">Choose your country, state and city.</p>

            <div className="flex flex-col gap-5">
              {/* Country */}
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Country <span className="text-red-500">*</span></label>
                <div className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-between text-[#081B3D] font-semibold">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-4 flex rounded-sm overflow-hidden border border-gray-200">
                      <div className="w-1/3 bg-[#008751]"></div>
                      <div className="w-1/3 bg-white"></div>
                      <div className="w-1/3 bg-[#008751]"></div>
                    </div>
                    Nigeria
                  </div>
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                </div>
              </div>

              {/* State */}
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">State <span className="text-red-500">*</span></label>
                <button 
                  onClick={() => setShowStateModal(true)} 
                  className={`w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 shadow-sm font-semibold flex items-center justify-between text-left focus:outline-none focus:border-[#081B3D] transition-all ${formData.state ? 'text-[#081B3D]' : 'text-gray-400'}`}
                >
                  {formData.state || 'Select a state'} 
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              {/* City */}
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">City or town <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  value={formData.city} 
                  onChange={(e) => setFormData({...formData, city: e.target.value})} 
placeholder="Enter your city or town" 
                  className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 text-[#081B3D] placeholder:text-gray-400 font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all" 
                />
              </div>

              {/* Currency */}
              <div>
                <label className="block text-sm font-bold text-[#081B3D] mb-2">Currency</label>
                <div className="w-full px-5 py-4 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-between text-[#081B3D] font-semibold">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded bg-[#008751] flex items-center justify-center text-white text-[12px] font-bold">₦</div>
                    NGN — Nigerian Naira
                  </div>
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 4: FEATURES */}
  {step === 4 && (
          <div className="animate-fade-in">
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-[#081B3D] mb-2 tracking-tight">What do you want<br/>to manage?</h1>
            <p className="text-gray-500 text-[15px] mb-8 font-medium">Select the features you need now.<br/>You can change this later.</p>

            <div className="flex flex-col gap-3">
              {FEATURES.map((feature) => {
                const isSelected = formData.features.includes(feature.id);
                return (
                  <button 
                    key={feature.id}
                    onClick={() => toggleFeature(feature.id)}
                    className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-all text-left"
                  >
                    <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-white">
                      <feature.icon className="w-6 h-6 text-[#081B3D]" strokeWidth={2} />
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="font-bold text-[#081B3D] text-[15px]">{feature.title}</h3>
                      <p className="text-[13px] text-gray-500 font-medium mt-0.5">{feature.desc}</p>
                    </div>
                    
                    {/* Green Checkmark exactly as mockup */}
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${isSelected ? 'bg-green-500' : 'bg-gray-200'}`}>
                      {isSelected && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SCREEN 5: REVIEW */}
        {step === 5 && (
          <div className="animate-fade-in pb-10">
            <h1 className="text-[32px] leading-[1.1] font-extrabold text-[#081B3D] mb-2 tracking-tight">
              Almost there, {formData.businessName.split(' ')[0] || 'Friend'}!
            </h1>
            <p className="text-gray-500 text-[15px] mb-8 font-medium">Review your business details before we create your workspace.</p>

            <div className="flex flex-col gap-3">
              
              {/* Business Card */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-4 flex items-center gap-4">
                <div className="w-14 h-14 bg-[#081B3D] rounded-2xl flex items-center justify-center flex-shrink-0">
                  <Store className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-extrabold text-[#081B3D] text-[17px]">{formData.businessName}</h3>
                  <p className="text-sm text-gray-600 font-medium mt-1">Fashion & tailoring</p>
                  <p className="text-sm text-gray-600 font-medium capitalize">{formData.salesType.replace('_', ' + ')}</p>
                </div>
                <button onClick={() => setStep(1)} className="p-3 text-[#081B3D]">
                  <Pencil size={18} />
                </button>
              </div>

              {/* Location Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center gap-4">
                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white">
                  <MapPin className="w-5 h-5 text-green-500" fill="currentColor" />
                </div>
                <p className="flex-1 font-semibold text-[#081B3D]">{formData.city}, {formData.state}, Nigeria</p>
                <button onClick={() => setStep(3)} className="p-3 text-[#081B3D]">
                  <Pencil size={18} />
                </button>
              </div>

              {/* Currency Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center gap-4">
                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white">
                  <div className="w-6 h-6 rounded bg-[#008751] flex items-center justify-center text-white text-[12px] font-bold">₦</div>
                </div>
                <p className="flex-1 font-semibold text-[#081B3D]">NGN — Nigerian Naira</p>
                <button onClick={() => setStep(3)} className="p-3 text-[#081B3D]">
                  <Pencil size={18} />
                </button>
              </div>

              {/* Features List */}
              <div className="mt-4">
                <h3 className="font-bold text-[#081B3D] text-lg mb-3">Your selected features</h3>
                <div className="flex flex-wrap gap-2">
                  {formData.features.map(featureId => {
                    const feature = FEATURES.find(f => f.id === featureId);
                    return (
                      <span key={featureId} className="bg-blue-50 text-blue-900 font-semibold text-sm px-4 py-2 rounded-full">
                        {feature.title.split(' ')[0]}
                      </span>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* STICKY BOTTOM BUTTON */}
      {step >= 1 && step <= 5 && (
        <div className="absolute bottom-0 left-0 w-full px-6 pb-10 pt-6 z-20 bg-gradient-to-t from-white via-white to-transparent">
          <button 
            onClick={step === 5 ? handleSubmit : handleNext} 
            disabled={
              isLoading ||
              (step === 1 && !formData.businessName.trim()) || 
              (step === 3 && !isLocationValid)
            }
            className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full flex items-center justify-center gap-2 shadow-xl active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <>{step === 5 ? 'Create my workspace' : 'Continue'} <ArrowRight size={20} strokeWidth={2.5} /></>}
          </button>
          {step === 5 && (
            <p className="text-center text-xs text-gray-500 mt-3 font-medium">You can edit your details later.</p>
          )}
        </div>
      )}

      {/* STATE MODAL */}
      {showStateModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4 pb-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl shadow-2xl flex flex-col h-[75vh] animate-slide-up">
            <div className="flex justify-between items-center p-6 border-b border-gray-100">
              <h3 className="font-extrabold text-[#081B3D] text-xl">Select State</h3>
              <button onClick={() => setShowStateModal(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {NIGERIAN_STATES.map((state) => (
                <button key={state} onClick={() => { setFormData({ ...formData, state }); setShowStateModal(false); }} className={`w-full text-left px-4 py-4 rounded-xl mb-1 font-semibold flex justify-between ${formData.state === state ? 'bg-blue-50 text-[#081B3D]' : 'text-gray-600'}`}>
                  {state} {formData.state === state && <Check className="w-5 h-5 text-[#F5A623]" strokeWidth={3} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ERROR MODAL */}
      {errorMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 flex flex-col items-center text-center animate-scale-in">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-extrabold text-[#081B3D] mb-2">Something went wrong</h3>
            <p className="text-gray-500 text-sm mb-6">{errorMessage}</p>
            <button onClick={() => setErrorMessage('')} className="w-full bg-[#081B3D] text-white font-bold py-3 rounded-full">Try Again</button>
          </div>
        </div>
      )}
    </div>
  );
}     
