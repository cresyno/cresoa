'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, BarChart3, ShoppingCart, Wallet, Globe } from 'lucide-react';

export default function Onboarding() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const router = useRouter();

  const handleNext = () => {
    if (currentSlide < 2) {
      setCurrentSlide(currentSlide + 1);
    } else {
      router.push('/signup');
    }
  };

  return (
    <div className="relative flex flex-col h-[100dvh] w-full bg-white overflow-hidden font-sans select-none">
      
      {/* Background Wave - Sits at the bottom behind everything */}
      <img 
        src="/images/wave-bg.png" 
        alt="Wave Background" 
        className="absolute bottom-0 left-0 w-full object-cover z-0 pointer-events-none" 
      />

      {/* Top Bar & Skip Button */}
      <div className="flex justify-end items-center px-6 pt-12 pb-2 z-20 relative">
        <button 
          onClick={() => router.push('/login')}
          className="text-[#081B3D] font-semibold text-sm hover:opacity-70 transition-opacity"
        >
          Skip
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative z-10 overflow-hidden">
        
        {/* SLIDE 1 */}
        {currentSlide === 0 && (
          <div className="flex flex-col h-full animate-fade-in px-6 relative">
            <h1 className="text-[38px] leading-[1.1] font-bold text-[#081B3D] mt-2">
              Your business.<br/>Better, with<br/>
              <span className="text-[#F5A623]">Cresoa.</span>
            </h1>
            <p className="text-gray-500 mt-3 text-[15px] leading-relaxed pr-8 font-medium">
              Manage your orders, customers, inventory and payments — all in one powerful app.
            </p>
            
            {/* Image Container */}
            <div className="absolute bottom-0 left-0 w-full flex justify-center items-end h-[55%]">
              <img 
                src="/images/slide1-graphic.png" 
                alt="Dashboard" 
                className="w-[105%] max-w-none object-contain object-bottom translate-y-6" 
              />
            </div>
          </div>
        )}

        {/* SLIDE 2 */}
        {currentSlide === 1 && (
          <div className="flex flex-col h-full animate-fade-in px-6 relative">
            <h1 className="text-[38px] leading-[1.1] font-bold text-[#081B3D] mt-2">
              Your business<br/>deserves its own<br/>
              <span className="text-[#F5A623]">website.</span>
            </h1>
            <p className="text-gray-500 mt-3 text-[15px] leading-relaxed pr-8 font-medium">
              Create a stunning online store and reach more customers.
            </p>
            
            {/* Image Container */}
            <div className="absolute bottom-0 left-0 w-full flex justify-center items-end h-[60%]">
              <img 
                src="/images/slide2-graphic.png" 
                alt="Website" 
                className="w-[95%] object-contain object-bottom translate-y-4" 
              />
            </div>
          </div>
        )}

        {/* SLIDE 3 */}
        {currentSlide === 2 && (
          <div className="flex flex-col h-full animate-fade-in px-6 relative">
            <h1 className="text-[38px] leading-[1.1] font-bold text-[#081B3D] mt-2">
              Less chasing.<br/>
              <span className="text-[#F5A623]">More growing.</span>
            </h1>
            <p className="text-gray-500 mt-3 text-[15px] leading-relaxed pr-8 font-medium">
              Track performance, manage operations and take your business further.
            </p>
            
            <div className="flex flex-col gap-3 mt-6 z-10">
              {/* Feature 1 */}
              <div className="flex items-center gap-4 bg-white/90 backdrop-blur-sm p-3 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-gray-100">
                <div className="w-10 h-10 rounded-full bg-[#081B3D] flex items-center justify-center flex-shrink-0">
                  <BarChart3 className="text-white w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[#081B3D] text-[15px]">Business Analytics</h3>
                  <p className="text-[13px] text-gray-500 font-medium">Know your numbers</p>
                </div>
              </div>
              
              {/* Feature 2 */}
              <div className="flex items-center gap-4 bg-white/90 backdrop-blur-sm p-3 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-gray-100">
                <div className="w-10 h-10 rounded-full bg-[#081B3D] flex items-center justify-center flex-shrink-0">
                  <ShoppingCart className="text-white w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[#081B3D] text-[15px]">Order Management</h3>
                  <p className="text-[13px] text-gray-500 font-medium">Stay on top of orders</p>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="flex items-center gap-4 bg-white/90 backdrop-blur-sm p-3 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-gray-100">
                <div className="w-10 h-10 rounded-full bg-[#081B3D] flex items-center justify-center flex-shrink-0">
                  <Wallet className="text-white w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[#081B3D] text-[15px]">Payments & Invoices</h3>
                  <p className="text-[13px] text-gray-500 font-medium">Get paid, effortlessly</p>
                </div>
              </div>
            </div>

            {/* Slide 3 Graphic (Chart) */}
            <div className="absolute bottom-0 right-0 w-[45%] z-0 opacity-90">
              <img src="/images/slide3-graphic.png" alt="Growth" className="w-full object-contain object-bottom" />
            </div>
          </div>
        )}
      </div>

      {/* Footer Controls (Dots & Buttons) */}
      <div className="relative z-20 px-6 pb-8 pt-4 flex flex-col items-center w-full mt-auto">
        
        {/* Dots */}
        <div className="flex justify-center gap-2 mb-6">
          {[0, 1, 2].map((index) => (
            <div 
              key={index}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentSlide ? 'w-6 bg-[#F5A623]' : 'w-2 bg-gray-300'
              }`}
            />
          ))}
        </div>

        {/* Buttons based on Slide */}
        {currentSlide < 2 ? (
          <button 
            onClick={handleNext}
            className="w-full bg-[#081B3D] text-white font-semibold py-4 rounded-full flex items-center justify-center gap-2 hover:bg-[#122a5c] transition-colors shadow-lg shadow-blue-900/20"
          >
            Next <ArrowRight size={20} />
          </button>
        ) : (
          <div className="w-full flex flex-col gap-3">
            <button 
              onClick={() => router.push('/signup')}
              className="w-full bg-[#F5A623] text-[#081B3D] font-bold py-4 rounded-full hover:bg-yellow-500 transition-colors shadow-lg shadow-yellow-600/20"
            >
              Create an Account
            </button>
            <button 
              onClick={() => router.push('/login')}
              className="w-full bg-white text-[#081B3D] font-bold py-4 rounded-full border-2 border-[#081B3D] hover:bg-gray-50 transition-colors"
            >
              Sign In
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
