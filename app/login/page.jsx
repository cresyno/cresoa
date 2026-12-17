'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../lib/supabaseClient';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    try {
      const { data: { session }, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      const { data: business } = await supabase
        .from('businesses')
        .select('id')
        .eq('owner_id', session.user.id)
        .single();

      if (business) {
        router.push('/dashboard');
      } else {
        router.push('/setup');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex flex-col min-h-[100dvh] w-full bg-[#FAFAFA] overflow-hidden font-sans">
      
      {/* Decorative Top Blob */}
      <div className="absolute top-0 right-0 w-[350px] h-[350px] bg-[#F0F4F8] rounded-full translate-x-[20%] -translate-y-[20%] z-0 pointer-events-none" />

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col px-6 z-10 pt-12 pb-24 relative">
        
        {/* Header Section */}
        <div className="relative mb-8 mt-4">
          
          {/* Logo */}
          <div className="flex items-center gap-2 mb-8 relative z-20">
            <img src="/favicon.png" alt="Cresoa" className="w-10 h-10 object-contain" />
            <span className="text-[#081B3D] font-extrabold text-2xl tracking-tight">Cresoa</span>
          </div>

          {/* 3D Graphic with a premium container to hide the white box */}
          <div className="absolute right-[-10px] top-0 w-[150px] h-[150px] bg-white rounded-[32px] shadow-[0_8px_30px_rgba(0,0,0,0.04)] flex items-center justify-center z-10 rotate-3">
            <img 
              src="/images/login-graphic.png" 
              alt="Login" 
              className="w-[90%] object-contain mix-blend-multiply" 
            />
          </div>

          {/* Headings */}
          <div className="relative z-20 w-[60%]">
            <h1 className="text-[42px] leading-[1.05] font-extrabold text-[#081B3D] mb-3 tracking-tight">
              Welcome<br />Back!
            </h1>
            <p className="text-gray-500 text-[15px] leading-relaxed font-semibold">
              Sign in to continue managing your business.
            </p>
            
            {/* Gold indicator bars */}
            <div className="flex gap-2 mt-6">
              <div className="h-1.5 w-10 bg-[#F5A623] rounded-full"></div>
              <div className="h-1.5 w-10 bg-gray-200 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Form Section - Now flows naturally below the header */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-6">
          
          {/* Email Input */}
          <div className="relative">
            <div className="absolute left-5 top-1/2 -translate-y-1/2">
              <Mail className="text-[#081B3D] w-5 h-5" strokeWidth={2.5} />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Email address"
              className="w-full pl-14 pr-5 py-4 rounded-full border border-gray-200 bg-white text-[#081B3D] placeholder:text-gray-400 font-bold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all"
            />
          </div>

          {/* Password Input */}
          <div className="relative">
            <div className="absolute left-5 top-1/2 -translate-y-1/2">
              <Lock className="text-[#081B3D] w-5 h-5" strokeWidth={2.5} />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Password"
              className="w-full pl-14 pr-14 py-4 rounded-full border border-gray-200 bg-white text-[#081B3D] placeholder:text-gray-400 font-bold focus:outline-none focus:border-[#081B3D] shadow-sm transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-5 top-1/2 -translate-y-1/2 text-[#081B3D]"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex justify-between items-center px-2 mt-1 mb-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <div className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="peer appearance-none w-5 h-5 border-2 border-[#081B3D] rounded bg-[#081B3D] transition-colors cursor-pointer"
                />
                <svg className="absolute w-3.5 h-3.5 text-white pointer-events-none" viewBox="0 0 14 10" fill="none">
                  <path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="text-[#081B3D] font-bold text-[13px]">Remember me</span>
            </label>
            
            <Link href="/forgot-password" className="text-[#081B3D] font-bold text-[13px] hover:underline">
              Forgot password?
            </Link>
          </div>

          {/* Submit Button */}
          <button 
            type="submit" 
            disabled={loading} 
            className="w-full bg-[#081B3D] text-white font-bold text-lg py-4 rounded-full flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-transform disabled:opacity-70 mt-2"
          >
            {loading ? 'Signing in...' : 'Sign In'} 
            {!loading && <ArrowRight size={20} strokeWidth={2.5} />}
          </button>
        </form>

        {/* Footer / Sign Up */}
        <div className="mt-8 text-center z-10 relative">
          <p className="text-[#081B3D] font-semibold text-[15px]">
            Don't have an account?{' '}
            <Link href="/signup" className="font-extrabold border-b-2 border-[#F5A623] pb-0.5 ml-1">
              Sign Up
            </Link>
          </p>
        </div>

      </div>

      {/* Bottom Waves (Fixed at bottom, background layers) */}
      <div className="absolute bottom-0 left-0 w-full h-[100px] z-0 pointer-events-none">
        <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full h-full" preserveAspectRatio="none">
          <path fill="#00A651" fillOpacity="1" d="M0,192L80,186.7C160,181,320,171,480,186.7C640,203,800,245,960,250.7C1120,256,1280,224,1360,208L1440,192L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z"></path>
          <path fill="#F5A623" fillOpacity="1" d="M0,224L80,213.3C160,203,320,181,480,186.7C640,192,800,224,960,234.7C1120,245,1280,235,1360,229.3L1440,224L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z"></path>
          <path fill="#081B3D" fillOpacity="1" d="M0,256L80,245.3C160,235,320,213,480,218.7C640,224,800,256,960,266.7C1120,277,1280,267,1360,261.3L1440,256L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z"></path>
        </svg>
      </div>

      {/* Custom Error Modal */}
      {errorMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-6 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 flex flex-col items-center text-center animate-scale-in">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-extrabold text-[#081B3D] mb-2">Login Failed</h3>
            <p className="text-gray-500 text-sm mb-6">{errorMessage}</p>
            <button onClick={() => setErrorMessage('')} className="w-full bg-[#081B3D] text-white font-bold py-3 rounded-full">Try Again</button>
          </div>
        </div>
      )}

    </div>
  );
}
