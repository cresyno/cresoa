'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../lib/supabaseClient';
import { User, Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, ArrowLeft } from 'lucide-react';

export default function SignUpPage() {
  const router = useRouter();
  
  // Form States
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  
  // OTP States
  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  // UI States
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Password Validation
  const passwordHasMinLength = password.length >= 8;
  const passwordHasNumber = /\d/.test(password);
  const passwordsMatch = password && password === confirmPassword;
  const isPasswordValid = passwordHasMinLength && passwordHasNumber;

  // Resend Timer Logic
  useEffect(() => {
    let interval;
    if (resendTimer > 0) {
      interval = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

const handleSignup = async (e) => {
  e.preventDefault();
  setMessage({ type: '', text: '' });

  if (!isPasswordValid || !passwordsMatch || !agreedToTerms) {
    setMessage({ type: 'error', text: 'Please check your password requirements and agree to the terms.' });
    return;
  }

  setLoading(true);

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName }
      }
    });

    if (error) throw error;

    // Since OTP is off, Supabase logs them in instantly. 
    // Send them straight to the Setup flow.
    router.push('/setup');
    
  } catch (err) {
    setMessage({ type: 'error', text: err.message || 'Signup failed. Please try again.' });
  } finally {
    setLoading(false);
  }
};
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'signup'
      });

      if (error) throw error;

      // Successfully verified! Route to setup
      router.push('/setup');
      
    } catch (err) {
      setMessage({ type: 'error', text: 'Invalid or expired code. Please try again.' });
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
      });

       if (error) throw error;
      
      setResendTimer(60);
      setMessage({ type: 'success', text: 'A new code has been sent!' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to resend code.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex flex-col min-h-[100dvh] w-full bg-white overflow-hidden font-sans">
      
      {/* Background Decorative Curves */}
      <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-[#081B3D] rounded-bl-[100px] z-0 pointer-events-none" />
      <div className="absolute top-0 right-0 w-[120px] h-[120px] bg-[#00A651] rounded-bl-[100px] z-0 pointer-events-none translate-x-4 -translate-y-4 opacity-80" />
      <img src="/images/wave-bg.png" alt="Wave Background" className="absolute bottom-0 left-0 w-full object-cover z-0 pointer-events-none" />

      <div className="flex-1 flex flex-col px-6 pt-16 pb-8 z-10 relative">
        
        {/* Header - Changes based on screen */}
        <div className="flex justify-between items-start mb-6 relative">
          <div className="w-[65%]">
            {showOtpScreen ? (
              <button onClick={() => setShowOtpScreen(false)} className="flex items-center text-gray-500 font-medium mb-6 hover:text-[#081B3D] transition-colors">
                <ArrowLeft size={18} className="mr-1" /> Back to signup
              </button>
            ) : (
              <Link href="/" className="flex items-center gap-2 mb-6">
                <img src="/favicon.png" alt="Cresoa" className="w-10 h-10 object-contain" />
                <span className="text-[#081B3D] font-bold text-xl tracking-tight">Cresoa</span>
              </Link>
            )}
            
            <h1 className="text-[34px] leading-[1.1] font-extrabold text-[#081B3D] mb-2">
              {showOtpScreen ? 'Verify Email' : 'Create Your\nAccount'}
            </h1>
            <p className="text-gray-500 text-[15px] leading-relaxed pr-2 font-medium">
              {showOtpScreen 
                ? `We sent a 6-digit code to ${email}`
                : 'Join Cresoa and turn your business ideas into reality.'}
            </p>
          </div>
          
          {!showOtpScreen && (
            <div className="absolute right-[-20px] top-0 w-[140px]">
              <img src="/images/signup-graphic.png" alt="Storefront" className="w-full object-contain drop-shadow-xl" />
            </div>
          )}
        </div>

        {/* ================= SIGNUP FORM ================= */}
        {!showOtpScreen ? (
          <form onSubmit={handleSignup} className="flex flex-col gap-4 mt-4 animate-fade-in">
            
            {/* Full Name */}
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#081B3D] w-5 h-5" />
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="Full Name" className="w-full pl-12 pr-4 py-4 rounded-full border border-gray-200 bg-white text-[#081B3D] placeholder:text-gray-400 font-medium focus:outline-none focus:border-[#081B3D] focus:ring-1 focus:ring-[#081B3D] transition-all shadow-sm" />
            </div>

            {/* Email */}
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#081B3D] w-5 h-5" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Email Address" className="w-full pl-12 pr-4 py-4 rounded-full border border-gray-200 bg-white text-[#081B3D] placeholder:text-gray-400 font-medium focus:outline-none focus:border-[#081B3D] focus:ring-1 focus:ring-[#081B3D] transition-all shadow-sm" />
            </div>

            {/* Password */}
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#081B3D] w-5 h-5" />
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Password" className="w-full pl-12 pr-12 py-4 rounded-full border border-gray-200 bg-white text-[#081B3D] placeholder:text-gray-400 font-medium focus:outline-none focus:border-[#081B3D] focus:ring-1 focus:ring-[#081B3D] transition-all shadow-sm" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#081B3D]">
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {/* Password Requirements */}
            {password.length > 0 && (
              <div className="flex gap-4 px-2 -mt-2 animate-fade-in">
                <span className={`text-xs font-semibold ${passwordHasMinLength ? 'text-green-500' : 'text-gray-400'}`}>{passwordHasMinLength ? '✓' : '○'} 8+ characters</span>
                <span className={`text-xs font-semibold ${passwordHasNumber ? 'text-green-500' : 'text-gray-400'}`}>{passwordHasNumber ? '✓' : '○'} 1 number</span>
              </div>
            )}

            {/* Confirm Password */}
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#081B3D] w-5 h-5" />
              <input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required placeholder="Confirm Password" className="w-full pl-12 pr-12 py-4 rounded-full border border-gray-200 bg-white text-[#081B3D] placeholder:text-gray-400 font-medium focus:outline-none focus:border-[#081B3D] focus:ring-1 focus:ring-[#081B3D] transition-all shadow-sm" />
            </div>

            {/* Match Warning */}
            {confirmPassword.length > 0 && !passwordsMatch && (
              <p className="text-xs text-red-500 px-2 -mt-2 font-semibold animate-fade-in">✕ Passwords do not match</p>
            )}

            {/* Terms Checkbox */}
            <label className="flex items-start gap-3 mt-2 cursor-pointer px-1">
              <div className="relative flex items-center justify-center mt-0.5">
                <input type="checkbox" checked={agreedToTerms} onChange={(e) => setAgreedToTerms(e.target.checked)} className="peer appearance-none w-5 h-5 border-2 border-[#081B3D] rounded bg-white checked:bg-[#081B3D] transition-colors cursor-pointer" />
                <svg className="absolute w-3.5 h-3.5 text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" viewBox="0 0 14 10" fill="none"><path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <span className="text-sm text-gray-600 font-medium">I agree to the <Link href="/terms" className="text-[#00A651] underline font-semibold">Terms</Link> and <Link href="/privacy" className="text-[#00A651] underline font-semibold">Privacy Policy</Link></span>
            </label>

            <button type="submit" disabled={loading} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full flex items-center justify-center gap-2 mt-4 shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-transform disabled:opacity-70">
              {loading ? 'Processing...' : 'Create Account'} {!loading && <ArrowRight size={20} />}
            </button>
          </form>
        ) : (
          
        /* ================= OTP SCREEN ================= */
          <form onSubmit={handleVerifyOtp} className="flex flex-col mt-4 animate-fade-in">
            
            <div className="flex justify-center mb-8">
              <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center">
                <ShieldCheck className="text-[#081B3D] w-8 h-8" />
              </div>
            </div>

            <div className="relative mb-6">
              <input 
                type="text" 
                value={otp} 
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} 
                required 
                placeholder="000000" 
                className="w-full text-center text-3xl tracking-[1em] font-bold py-4 rounded-2xl border-2 border-gray-200 bg-white text-[#081B3D] focus:outline-none focus:border-[#081B3D] transition-all shadow-sm" 
              />
            </div>

            <button type="submit" disabled={loading || otp.length !== 6} className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-transform disabled:opacity-70">
              {loading ? 'Verifying...' : 'Verify Code'} {!loading && <ArrowRight size={20} />}
            </button>

            <div className="text-center mt-6">
              <p className="text-gray-500 text-sm mb-2">Didn't receive the code?</p>
              <button type="button" onClick={handleResendOtp} disabled={resendTimer > 0 || loading} className={`font-bold text-sm ${resendTimer > 0 ? 'text-gray-400' : 'text-[#F5A623] hover:underline'}`}>
                {resendTimer > 0 ? `Resend available in ${resendTimer}s` : 'Resend Code'}
              </button>
            </div>
          </form>
        )}

        {/* Global Error/Success Messages */}
        {message.text && (
          <p className={`text-sm text-center font-medium mt-6 ${message.type === 'error' ? 'text-red-500' : 'text-green-600'}`}>
            {message.text}
          </p>
        )}

        {/* Footer - Hide on OTP screen to keep it clean */}
        {!showOtpScreen && (
          <div className="mt-auto pt-8 pb-4 flex items-center justify-center gap-3">
            <div className="h-[1px] bg-gray-200 flex-1"></div>
            <p className="text-[#081B3D] font-medium text-sm whitespace-nowrap">Already have an account? <Link href="/login" className="font-bold border-b-2 border-[#F5A623] pb-0.5 ml-1">Sign In</Link></p>
            <div className="h-[1px] bg-gray-200 flex-1"></div>
          </div>
        )}

      </div>
    </div>
  );
}
