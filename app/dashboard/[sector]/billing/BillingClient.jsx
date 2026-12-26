'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabaseClient';
import { PLANS } from '../../../../lib/planLimits';
import {
  ArrowLeft, Crown, Sparkles, Clock, AlertCircle, CheckCircle2,
  Loader2, X, Check, CreditCard, Receipt
} from 'lucide-react';

const PLAN_ORDER = ['free', 'starter', 'pro'];

const PLAN_TAGLINES = {
  free: 'Perfect for getting started',
  starter: 'For growing businesses',
  pro: 'For established operations',
};

export default function BillingClient() {
  const router = useRouter();
  const params = useParams();
  const sector = (params.sector || 'fashion').toLowerCase();
  const verifyAttempted = useRef(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [businessId, setBusinessId] = useState(null);
  const [userEmail, setUserEmail] = useState(null);
  const [plan, setPlan] = useState(null);
  const [business, setBusiness] = useState(null);
  const [status, setStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [upgrading, setUpgrading] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const [toast, setToast] = useState({ message: '', type: 'success' });
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 4000);
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');
      setUserEmail(session.user.email || null);

      const { data: biz } = await supabase.from('businesses').select('id').eq('owner_id', session.user.id).single();
      if (!biz) return;
      setBusinessId(biz.id);

      const res = await fetch(`/api/subscription/status?business_id=${biz.id}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to load subscription');

      setBusiness(result.business);
      setPlan(result.plan);
      setStatus(result.status);
      setHistory(result.history || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handlePaymentReturn = useCallback(async (reference) => {
    setVerifying(true);
    try {
      const res = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`);
      const result = await res.json();
      if (res.ok && result.status === 'success') {
        showToast(`Subscription activated — ${result.plan} plan`, 'success');
        window.history.replaceState({}, '', `/dashboard/${sector}/billing`);
        await loadStatus();
      } else {
        showToast(result.error || 'Payment verification failed', 'error');
      }
    } catch (err) {
      showToast('Verification failed. Contact support if payment was charged.', 'error');
    } finally {
      setVerifying(false);
    }
  }, [sector, loadStatus, showToast]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const ref = urlParams.get('reference') || urlParams.get('trxref');
    if (ref && !verifyAttempted.current) {
      verifyAttempted.current = true;
      handlePaymentReturn(ref);
    } else {
      loadStatus();
    }
  }, [handlePaymentReturn, loadStatus]);

  const handleUpgrade = async (planId) => {
    if (!businessId) return;
    setUpgrading(planId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.replace('/login');

      const res = await fetch('/api/paystack/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ businessId, planId, email: userEmail }),
      });
      const result = await res.json();
      if (!res.ok || !result.authorization_url) {
        throw new Error(result.error || 'Failed to start payment');
      }
      window.location.href = result.authorization_url;
    } catch (err) {
      showToast(err.message || 'Upgrade failed', 'error');
      setUpgrading(null);
    }
  };

  const formatNaira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');
  const formatDate = (d) => !d ? '—' : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const formatDateTime = (d) => !d ? '—' : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  if (loading || verifying) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">
          {verifying ? 'Confirming your payment...' : 'Loading billing...'}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-extrabold text-[#081B3D] mb-2">Couldn't load billing</h2>
        <p className="text-gray-500 mb-6">{error}</p>
        <button onClick={loadStatus} className="bg-[#081B3D] text-white px-8 py-3 rounded-full font-bold">Try Again</button>
      </div>
    );
  }

  const currentPlanId = business?.plan || 'free';
  const isTrialActive = status?.status === 'trial';
  const isPaidActive = status?.status === 'active';
  const isBeta = status?.status === 'beta';
  const isBetaExpired = status?.status === 'beta-expired';

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">

      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => router.push(`/dashboard/${sector}`)}
          className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center border border-gray-100"
        >
          <ArrowLeft className="w-5 h-5 text-[#081B3D]" />
        </button>
        <h1 className="text-[22px] font-extrabold text-[#081B3D]">Billing</h1>
      </div>

      {/* Current plan hero */}
      <div className="relative bg-gradient-to-br from-[#0A1C3A] to-[#102a5c] rounded-[28px] p-6 shadow-[0_12px_40px_rgba(8,27,61,0.25)] overflow-hidden mb-5">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl translate-x-10 -translate-y-10 pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-blue-200/80 text-[11px] font-bold uppercase tracking-wider mb-1">Current Plan</p>
              <h2 className="text-white text-[28px] font-extrabold leading-tight">{plan?.name || 'Free'}</h2>
            </div>
            {plan?.badge && (
              <div className="bg-[#F5A623] text-[#081B3D] px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider">
                {plan.badge}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 mb-5">
            {isTrialActive && (
              <div className="bg-[#F5A623]/20 text-[#F5A623] border border-[#F5A623]/30 px-2.5 py-1 rounded-md text-[11px] font-extrabold">
                {status.message}
              </div>
            )}
            {isPaidActive && (
              <div className="bg-green-500/20 text-green-300 border border-green-500/30 px-2.5 py-1 rounded-md text-[11px] font-extrabold">
                Active
              </div>
            )}
            {isBeta && (
              <div className="bg-purple-500/20 text-purple-200 border border-purple-500/30 px-2.5 py-1 rounded-md text-[11px] font-extrabold">
                {status.message}
              </div>
            )}
            {isBetaExpired && (
              <div className="bg-red-500/20 text-red-300 border border-red-500/30 px-2.5 py-1 rounded-md text-[11px] font-extrabold">
                {status.message}
              </div>
            )}
            {currentPlanId === 'free' && !isTrialActive && !isBeta && !isBetaExpired && (
              <div className="bg-white/10 text-blue-200 px-2.5 py-1 rounded-md text-[11px] font-extrabold">
                Free forever
              </div>
            )}
          </div>

          <div className="h-[1px] bg-white/10 w-full mb-4"></div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-blue-200/80 text-[10px] font-bold uppercase tracking-wider mb-1">Price</p>
              <p className="text-white font-extrabold text-[16px]">
                {plan?.price === 0 ? 'Free' : `${formatNaira(plan?.price)}/mo`}
              </p>
            </div>
            <div>
              <p className="text-blue-200/80 text-[10px] font-bold uppercase tracking-wider mb-1">
                {isTrialActive ? 'Trial ends' : isBeta ? 'Beta ends' : isPaidActive ? 'Renews' : 'Status'}
              </p>
              <p className="text-white font-extrabold text-[16px]">
                {isTrialActive
                  ? formatDate(business?.trial_ends_at)
                  : isBeta && business?.beta_expires_at
                  ? formatDate(business.beta_expires_at)
                  : business?.subscription_expires_at
                  ? formatDate(business.subscription_expires_at)
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Available plans */}
      <div className="mb-5">
        <h3 className="text-[17px] font-extrabold text-[#081B3D] mb-3 px-1">Available Plans</h3>

        <div className="flex flex-col gap-3">
          {PLAN_ORDER.filter(p => p !== currentPlanId).map(planId => {
            const p = PLANS[planId];
            if (!p) return null;
            return (
              <div key={planId} className={`rounded-[24px] p-5 border-2 transition-all ${
                planId === 'pro' ? 'border-[#081B3D] bg-white shadow-lg' : 'border-gray-100 bg-white'
              }`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-[18px] font-extrabold text-[#081B3D]">{p.name}</h4>
                      {planId === 'starter' && <Sparkles className="w-4 h-4 text-[#F5A623]" />}
                      {planId === 'pro' && <Crown className="w-4 h-4 text-[#F5A623]" />}
                    </div>
                    <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{PLAN_TAGLINES[planId]}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[22px] font-extrabold text-[#081B3D]">{formatNaira(p.price)}</p>
                    <p className="text-[10px] font-bold text-gray-500 uppercase">per month</p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 mb-4">
                  {(p.features || []).map((f, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" strokeWidth={3} />
                      <span className="text-[13px] font-semibold text-gray-600">{f}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => handleUpgrade(planId)}
                  disabled={!!upgrading || verifying}
                  className={`w-full font-bold text-[15px] py-3.5 rounded-full flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50 ${
                    planId === 'pro'
                      ? 'bg-[#081B3D] text-white shadow-lg'
                      : 'bg-[#F5A623] text-[#081B3D] shadow-lg'
                  }`}
                >
                  {upgrading === planId ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      Upgrade to {p.name}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Billing history */}
      <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Receipt className="w-5 h-5 text-[#081B3D]" />
          <h2 className="text-[16px] font-extrabold text-[#081B3D]">Billing History</h2>
        </div>

        {history.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
            <Receipt className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500 text-sm font-medium">No billing history yet</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {history.map(h => {
              const isSuccess = h.status === 'success';
              const isPending = h.status === 'pending';
              return (
                <div key={h.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="font-extrabold text-[#081B3D] text-[14px]">
                      {h.old_plan && h.old_plan !== h.new_plan
                        ? `${h.old_plan} → ${h.new_plan}`
                        : h.new_plan}
                    </p>
                    <p className="text-gray-500 text-[11px] font-medium mt-0.5">{formatDateTime(h.created_at)}</p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <p className="font-extrabold text-[#081B3D] text-[14px]">{formatNaira(h.amount_paid)}</p>
                    <p className={`text-[10px] font-extrabold uppercase tracking-wider mt-0.5 ${
                      isSuccess ? 'text-green-600' : isPending ? 'text-orange-500' : 'text-red-500'
                    }`}>
                      {isSuccess ? '✓ Paid' : isPending ? 'Pending' : h.status}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Info card */}
      <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100 mb-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[13px] font-bold text-[#081B3D] mb-1">How billing works</p>
            <p className="text-[12px] text-gray-600 font-medium leading-relaxed">
              Plans are charged monthly via Paystack. No auto-charge — pay manually when you want to renew.
              Your plan expires 30 days after payment.
            </p>
          </div>
        </div>
      </div>

      {toast.message && (
        <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-xl font-bold text-sm z-50 flex items-center gap-2 max-w-[90%] ${
          toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-[#081B3D] text-white'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="w-5 h-5 flex-shrink-0" /> : <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0" />}
          <span className="truncate">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
