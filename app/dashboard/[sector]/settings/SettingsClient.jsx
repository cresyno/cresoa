'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabaseClient';
import {
  ArrowLeft, User, Building2, Palette, Share2, Camera, Loader2,
  CheckCircle2, AlertCircle, X, Search, Check, ShieldCheck,
  Save, MapPin, Phone, Mail, MessageCircle, Globe
} from 'lucide-react';

const PAYMENT_TERMS_DEFAULTS = {
  fashion: '50% deposit required before work begins',
  repairs: 'Full payment due on completion',
  printing: '50% deposit required to start production',
};

const SOCIAL_FIELDS = [
  { key: 'facebook', label: 'Facebook', placeholder: 'facebook.com/yourbusiness' },
  { key: 'instagram', label: 'Instagram', placeholder: 'instagram.com/yourbusiness' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'tiktok.com/@yourbusiness' },
  { key: 'youtube', label: 'YouTube', placeholder: 'youtube.com/@yourbusiness' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'linkedin.com/company/yourbusiness' },
  { key: 'google_business', label: 'Google Business', placeholder: 'g.page/yourbusiness' },
];

export default function SettingsClient() {
  const router = useRouter();
  const params = useParams();
  const sector = (params.sector || '').toLowerCase();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [businessId, setBusinessId] = useState(null);
  const [paymentEnabled, setPaymentEnabled] = useState(false);
  const [subaccountCode, setSubaccountCode] = useState(null);

  // Profile
  const [profile, setProfile] = useState({
    name: '', phone: '', whatsapp: '', email: '', address: '', description: '', logo_url: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Bank
  const [bank, setBank] = useState({
    bank_name: '', bank_code: '', account_number: '', account_name: '',
    cac_number: '', tin_number: '', payment_terms: '',
  });
  const [savingBank, setSavingBank] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [resolvingAccount, setResolvingAccount] = useState(false);
  const [resolveError, setResolveError] = useState('');

  // Tracking
  const [tracking, setTracking] = useState({
    tracking_primary_color: '#081B3D',
    tracking_bg_color: '#F8FAFC',
    tracking_logo_url: '',
    tracking_welcome_message: '',
    tracking_footer_message: '',
  });
  const [savingTracking, setSavingTracking] = useState(false);

  // Social
  const [socials, setSocials] = useState({
    facebook: '', instagram: '', tiktok: '', youtube: '', linkedin: '', google_business: '',
  });
  const [savingSocials, setSavingSocials] = useState(false);

  // Bank picker
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [banks, setBanks] = useState([]);
  const [bankSearch, setBankSearch] = useState('');

  // Toast
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3000);
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');

      const { data: biz } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
      if (!biz) return;
      setBusinessId(biz.id);

      const res = await fetch(`/api/settings?business_id=${biz.id}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to load settings');

      const b = result.business;
      setPaymentEnabled(result.payment_enabled);
      setSubaccountCode(result.payout?.paystack_subaccount_code || null);

      setProfile({
        name: b.name || '',
        phone: b.phone || '',
        whatsapp: b.whatsapp || '',
        email: b.email || '',
        address: b.address || '',
        description: b.description || '',
        logo_url: b.logo_url || '',
      });

      setBank({
        bank_name: b.bank_name || '',
        bank_code: result.payout?.bank_code || '',
        account_number: b.account_number || '',
        account_name: b.account_name || '',
        cac_number: b.cac_number || '',
        tin_number: b.tin_number || '',
        payment_terms: b.payment_terms || PAYMENT_TERMS_DEFAULTS[sector] || '',
      });

      setTracking({
        tracking_primary_color: b.tracking_primary_color || '#081B3D',
        tracking_bg_color: b.tracking_bg_color || '#F8FAFC',
        tracking_logo_url: b.tracking_logo_url || '',
        tracking_welcome_message: b.tracking_welcome_message || '',
        tracking_footer_message: b.tracking_footer_message || '',
      });

      setSocials({
        facebook: b.facebook || '',
        instagram: b.instagram || '',
        tiktok: b.tiktok || '',
        youtube: b.youtube || '',
        linkedin: b.linkedin || '',
        google_business: b.google_business || '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [router, sector]);

  useEffect(() => { loadSettings(); }, [loadSettings]);

  // ─── Auto-resolve account name when account_number is 10 digits + bank picked ───
  useEffect(() => {
    const num = bank.account_number;
    const code = bank.bank_code;

    if (num.length !== 10 || !code) {
      setResolveError('');
      setResolvingAccount(false);
      return;
    }

    let cancelled = false;
    setResolvingAccount(true);
    setResolveError('');

    const timer = setTimeout(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || cancelled) return;
        const res = await fetch(
          `/api/payments/resolve-account?account_number=${encodeURIComponent(num)}&bank_code=${encodeURIComponent(code)}`,
          { headers: { Authorization: `Bearer ${session.access_token}` } }
        );
        const result = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setResolveError(result.error || 'Account not found. Check bank and number.');
          setBank(prev => ({ ...prev, account_name: '' }));
        } else {
          setResolveError('');
          setBank(prev => ({ ...prev, account_name: result.account_name }));
        }
      } catch (err) {
        if (!cancelled) {
          setResolveError('Could not verify. Try again.');
        }
      } finally {
        if (!cancelled) setResolvingAccount(false);
      }
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [bank.account_number, bank.bank_code]);

  const loadBanks = useCallback(async () => {
    if (banks.length > 0) return;
    try {
      const res = await fetch('/api/payments/banks');
      const result = await res.json();
      setBanks(result.banks || []);
    } catch (err) {
      console.error('Banks fetch error:', err);
    }
  }, [banks.length]);

  const openBankPicker = () => {
    loadBanks();
    if (bank.bank_name) setBankSearch(bank.bank_name);
    setShowBankPicker(true);
  };

  const saveProfile = async () => {
    if (!profile.name.trim()) return showToast('Business name is required', 'error');
    setSavingProfile(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ business_id: businessId, ...profile }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to save');
      showToast('Profile saved');
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const saveBank = async () => {
    setSavingBank(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/settings/bank', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          business_id: businessId,
          bank_name: bank.bank_name,
          account_number: bank.account_number,
          account_name: bank.account_name,
          cac_number: bank.cac_number,
          tin_number: bank.tin_number,
          payment_terms: bank.payment_terms,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to save');
      showToast('Bank details saved');
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSavingBank(false);
    }
  };

  const enablePayments = async () => {
    if (!bank.bank_name) return showToast('Select a bank first', 'error');
    if (!bank.bank_code) return showToast('Pick a bank from the list', 'error');
    if (!bank.account_number || !/^\d{10}$/.test(bank.account_number)) return showToast('Enter a valid 10-digit account number', 'error');
    if (!bank.account_name) return showToast('Account not verified yet', 'error');
    if (resolveError) return showToast(resolveError, 'error');

    setEnabling(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/settings/enable-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          business_id: businessId,
          bank_code: bank.bank_code,
          bank_name: bank.bank_name,
          account_number: bank.account_number,
          payment_terms: bank.payment_terms,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to enable payments');
      setPaymentEnabled(true);
      setSubaccountCode(result.subaccount_code);
      if (result.account_name) {
        setBank(prev => ({ ...prev, account_name: result.account_name }));
      }
      showToast('Online payments enabled!');
    } catch (err) {
      showToast(err.message || 'Failed to enable payments', 'error');
    } finally {
      setEnabling(false);
    }
  };

  const saveTracking = async () => {
    setSavingTracking(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ business_id: businessId, ...tracking }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to save');
      showToast('Tracking page saved');
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSavingTracking(false);
    }
  };

  const saveSocials = async () => {
    setSavingSocials(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ business_id: businessId, ...socials }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to save');
      showToast('Social links saved');
    } catch (err) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSavingSocials(false);
    }
  };

  const handleLogoPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return showToast('Logo must be under 3MB', 'error');

    setUploadingLogo(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const ext = file.name.split('.').pop();
      const path = `${businessId}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('business-logos').upload(path, file, { upsert: false });
      if (upErr) throw upErr;
      const { data: { publicUrl } } = supabase.storage.from('business-logos').getPublicUrl(path);
      setProfile(prev => ({ ...prev, logo_url: publicUrl }));
      showToast('Logo uploaded — click Save Profile to keep');
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const selectBank = (b) => {
    setBank(prev => ({ ...prev, bank_name: b.name, bank_code: b.code }));
    setShowBankPicker(false);
    setBankSearch('');
  };

  const filteredBanks = bankSearch
    ? banks.filter(b => b.name.toLowerCase().includes(bankSearch.toLowerCase()))
    : banks;

  const accountIsResolved = !!bank.account_name && !resolvingAccount && !resolveError;
  const canEnable = accountIsResolved && !!bank.bank_name;

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading settings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-extrabold text-[#081B3D] mb-2">Couldn't load settings</h2>
        <p className="text-gray-500 mb-6">{error}</p>
        <button onClick={loadSettings} className="bg-[#081B3D] text-white px-8 py-3 rounded-full font-bold">Try Again</button>
      </div>
    );
  }

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">

      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => router.push(`/dashboard/${sector}`)}
          className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100"
        >
          <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
        </button>
        <h1 className="text-[22px] font-extrabold text-[#081B3D]">Settings</h1>
      </div>

      {/* ─── Profile ─── */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <User className="w-5 h-5 text-[#081B3D]" />
          <h2 className="text-[16px] font-extrabold text-[#081B3D]">Business Profile</h2>
        </div>

        <div className="flex justify-center mb-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="relative w-20 h-20 rounded-2xl bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden active:scale-95 transition-transform"
          >
            {profile.logo_url ? (
              <img src={profile.logo_url} alt="Logo" className="w-full h-full object-cover" />
            ) : uploadingLogo ? (
              <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
            ) : (
              <Camera className="w-6 h-6 text-gray-400" />
            )}
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoPick} />
        </div>

        <div className="flex flex-col gap-3">
          <Field label="Business Name" required icon={<Building2 className="w-4 h-4" />}>
            <input type="text" value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })}
              placeholder="Enter your business name"
              className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
          </Field>
          <Field label="Phone" icon={<Phone className="w-4 h-4" />}>
            <input type="tel" value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })}
              placeholder="e.g. 08012345678"
              className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
          </Field>
          <Field label="WhatsApp" icon={<MessageCircle className="w-4 h-4" />}>
            <input type="tel" value={profile.whatsapp} onChange={e => setProfile({ ...profile, whatsapp: e.target.value })}
              placeholder="WhatsApp number for customer chat"
              className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
          </Field>
          <Field label="Email" icon={<Mail className="w-4 h-4" />}>
            <input type="email" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })}
              placeholder="Business contact email"
              className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
          </Field>
          <Field label="Address" icon={<MapPin className="w-4 h-4" />}>
            <input type="text" value={profile.address} onChange={e => setProfile({ ...profile, address: e.target.value })}
              placeholder="Street address"
              className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
          </Field>
          <div>
            <label className="block text-sm font-bold text-[#081B3D] mb-1.5">Description <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea value={profile.description} onChange={e => setProfile({ ...profile, description: e.target.value })}
              rows={3} placeholder="Briefly describe what your business does"
              className="w-full px-4 py-3 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all resize-none" />
          </div>
          <SaveButton onClick={saveProfile} loading={savingProfile} label="Save Profile" />
        </div>
      </div>

      {/* ─── Bank & Payments ─── */}
<div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#081B3D]" />
            <h2 className="text-[16px] font-extrabold text-[#081B3D]">Bank & Payments</h2>
          </div>
          {paymentEnabled && (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-green-100 text-green-700 text-[10px] font-extrabold">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
              Enabled
            </div>
          )}
        </div>

        {paymentEnabled && subaccountCode && (
          <div className="bg-green-50 border border-green-100 rounded-2xl p-3 mb-4">
            <p className="text-[11px] font-extrabold text-green-700 uppercase tracking-wider mb-1">Paystack Subaccount</p>
            <p className="text-[#081B3D] font-bold text-sm font-mono">{subaccountCode}</p>
            <p className="text-[11px] text-green-600 font-medium mt-1">Your business can now receive payments via tracking links</p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <div>
            <label className="block text-sm font-bold text-[#081B3D] mb-1.5">Bank</label>
            <button
              type="button"
              onClick={openBankPicker}
              className="w-full px-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent flex items-center justify-between text-left focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
            >
              <span className={`font-semibold ${bank.bank_name ? 'text-[#081B3D]' : 'text-gray-400'}`}>
                {bank.bank_name || 'Select your bank'}
              </span>
              <Search className="w-4 h-4 text-gray-400" />
            </button>
          </div>

          <Field label="Account Number">
            <input
              type="tel"
              value={bank.account_number}
              onChange={e => setBank({ ...bank, account_number: e.target.value.replace(/\D/g, '').slice(0, 10) })}
              placeholder="10-digit account number"
              className="w-full px-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all"
            />
          </Field>

          {/* Account Name — read-only, auto-resolved from bank */}
          <div>
            <label className="block text-sm font-bold text-[#081B3D] mb-1.5">Account Name</label>
            <div className="relative">
              <input
                type="text"
                value={bank.account_name}
                readOnly
                placeholder={
                  resolvingAccount
                    ? 'Verifying account...'
                    : 'Auto-filled from bank after entering account number'
                }
                className="w-full px-4 py-3.5 pr-12 rounded-2xl bg-gray-100 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 cursor-not-allowed"
              />
              {resolvingAccount && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#081B3D] animate-spin" />
              )}
              {bank.account_name && !resolvingAccount && (
                <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" />
              )}
            </div>
            {resolveError && (
              <p className="text-xs text-red-500 font-semibold mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {resolveError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="CAC Number">
              <input type="text" value={bank.cac_number} onChange={e => setBank({ ...bank, cac_number: e.target.value })}
                placeholder="RC-123456"
                className="w-full px-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
            </Field>
            <Field label="TIN Number">
              <input type="text" value={bank.tin_number} onChange={e => setBank({ ...bank, tin_number: e.target.value })}
                placeholder="TIN"
                className="w-full px-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
            </Field>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#081B3D] mb-1.5">Payment Terms <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea value={bank.payment_terms} onChange={e => setBank({ ...bank, payment_terms: e.target.value })}
              rows={2} placeholder="e.g. 50% deposit required before work begins"
              className="w-full px-4 py-3 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all resize-none" />
          </div>

          <SaveButton onClick={saveBank} loading={savingBank} label="Save Bank Details" />

          <button
            type="button"
            onClick={enablePayments}
            disabled={enabling || !canEnable}
            className="w-full bg-gradient-to-r from-[#F5A623] to-[#E8941A] text-white font-bold text-[15px] py-4 rounded-full flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 active:scale-[0.98] transition-transform disabled:opacity-50"
          >
            {enabling ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                {paymentEnabled ? 'Update Payment Settings' : 'Enable Online Payments'}
              </>
            )}
          </button>
          {!canEnable && !enabling && (
            <p className="text-[11px] text-gray-500 text-center font-medium">
              {resolvingAccount
                ? 'Verifying account with your bank...'
                : resolveError
                ? 'Fix account details above to enable payments'
                : 'Enter bank + 10-digit account number to verify'}
            </p>
          )}
        </div>
      </div>

      {/* ─── Tracking Page ─── */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Palette className="w-5 h-5 text-[#081B3D]" />
          <h2 className="text-[16px] font-extrabold text-[#081B3D]">Tracking Page</h2>
        </div>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-[#081B3D] mb-1.5">Primary Color</label>
              <div className="flex items-center gap-2">
                <input type="color" value={tracking.tracking_primary_color}
                  onChange={e => setTracking({ ...tracking, tracking_primary_color: e.target.value })}
                  className="w-12 h-12 rounded-xl border border-gray-200 cursor-pointer" />
                <input type="text" value={tracking.tracking_primary_color}
                  onChange={e => setTracking({ ...tracking, tracking_primary_color: e.target.value })}
                  className="flex-1 px-3 py-3 rounded-xl bg-gray-50 border border-transparent text-[#081B3D] font-mono font-semibold text-[12px] focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-[#081B3D] mb-1.5">Background</label>
              <div className="flex items-center gap-2">
                <input type="color" value={tracking.tracking_bg_color}
                  onChange={e => setTracking({ ...tracking, tracking_bg_color: e.target.value })}
                  className="w-12 h-12 rounded-xl border border-gray-200 cursor-pointer" />
                <input type="text" value={tracking.tracking_bg_color}
                  onChange={e => setTracking({ ...tracking, tracking_bg_color: e.target.value })}
                  className="flex-1 px-3 py-3 rounded-xl bg-gray-50 border border-transparent text-[#081B3D] font-mono font-semibold text-[12px] focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-[#081B3D] mb-1.5">Welcome Message</label>
            <input type="text" value={tracking.tracking_welcome_message}
              onChange={e => setTracking({ ...tracking, tracking_welcome_message: e.target.value })}
              placeholder="Shown at the top of the customer's tracking page"
              className="w-full px-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
          </div>
          <div>
            <label className="block text-sm font-bold text-[#081B3D] mb-1.5">Footer Message</label>
            <input type="text" value={tracking.tracking_footer_message}
              onChange={e => setTracking({ ...tracking, tracking_footer_message: e.target.value })}
              placeholder="Shown at the bottom — e.g. Thank you for your business"
              className="w-full px-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
          </div>
          <SaveButton onClick={saveTracking} loading={savingTracking} label="Save Tracking Page" />
        </div>
      </div>

      {/* ─── Social Links ─── */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Share2 className="w-5 h-5 text-[#081B3D]" />
          <h2 className="text-[16px] font-extrabold text-[#081B3D]">Social Links</h2>
        </div>
        <div className="flex flex-col gap-3">
          {SOCIAL_FIELDS.map(field => (
            <Field key={field.key} label={field.label}>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={socials[field.key]}
                  onChange={e => setSocials({ ...socials, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
            </Field>
          ))}
          <SaveButton onClick={saveSocials} loading={savingSocials} label="Save Social Links" />
        </div>
      </div>

      {/* Bank Picker Modal */}
      {showBankPicker && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm px-4 pb-4 sm:items-center sm:p-0">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col h-[75vh] sm:h-[60vh]">
            <div className="p-5 border-b border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-extrabold text-[#081B3D]">Select Bank</h3>
                <button onClick={() => setShowBankPicker(false)} className="p-2 bg-gray-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={bankSearch} onChange={e => setBankSearch(e.target.value)}
                  placeholder="Search banks..."
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-gray-50 border border-transparent text-[#081B3D] font-semibold placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#081B3D] transition-all" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {banks.length === 0 ? (
                <div className="text-center py-8"><Loader2 className="w-6 h-6 text-gray-400 animate-spin mx-auto" /></div>
              ) : filteredBanks.length === 0 ? (
                <p className="text-center text-gray-500 py-8 text-sm">No banks match "{bankSearch}"</p>
              ) : (
                filteredBanks.map(b => (
                  <button key={b.code} onClick={() => selectBank(b)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl mb-1 flex items-center justify-between font-semibold text-[14px] transition-colors ${
                      bank.bank_code === b.code ? 'bg-blue-50 text-[#081B3D]' : 'text-gray-700 hover:bg-gray-50'
                    }`}>
                    <span>{b.name}</span>
                    {bank.bank_code === b.code && <Check className="w-5 h-5 text-[#F5A623]" strokeWidth={3} />}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {toast.message && (
        <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 flex items-center gap-2 ${
          toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-[#081B3D] text-white'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5 text-green-400" />}
          {toast.message}
        </div>
      )}
    </div>
  );
}

function Field({ label, required, icon, children }) {
  return (
    <div>
      <label className="block text-sm font-bold text-[#081B3D] mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        {icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">{icon}</div>}
        {children}
      </div>
    </div>
  );
}

function SaveButton({ onClick, loading, label }) {
  return (
    <button type="button" onClick={onClick} disabled={loading}
      className="w-full bg-[#081B3D] text-white font-bold text-[14px] py-3.5 rounded-full flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50">
      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-4 h-4" />{label}</>}
    </button>
  );
}
