'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '../lib/supabaseClient';
import { 
  Home, ClipboardList, Users, Box, Wallet, BarChart3, 
  Settings, Headphones, LogOut, ChevronDown, Store, Crown, X, Layers
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose, sector }) {
  const pathname = usePathname();
  const router = useRouter();
  const [business, setBusiness] = useState({ name: 'Loading...', sector: sector });

  useEffect(() => {
    const fetchBusiness = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from('businesses')
          .select('name, sector')
          .eq('owner_id', session.user.id)
          .single();
        if (data) setBusiness({ name: data.name, sector: data.sector });
      }
    };
    fetchBusiness();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  // Notice how the paths use the `${sector}` variable safely
  const navItems = [
    { name: 'Dashboard', icon: Home, path: `/dashboard/${sector}` },
    { name: 'Orders', icon: ClipboardList, path: `/dashboard/${sector}/orders` },
    { name: 'Group Orders', icon: Layers, path: `/dashboard/${sector}/group-orders` },
    { name: 'Customers', icon: Users, path: `/dashboard/${sector}/customers` },
    { name: 'Inventory', icon: Box, path: `/dashboard/${sector}/inventory` },
    { name: 'Payments', icon: Wallet, path: `/dashboard/${sector}/payments` },
    { name: 'Analytics', icon: BarChart3, path: `/dashboard/${sector}/analytics` },
  ];

  const bottomItems = [
    { name: 'Settings', icon: Settings, path: `/dashboard/${sector}/settings` },
    { name: 'Help & Support', icon: Headphones, path: `/dashboard/${sector}/support` },
  ];

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      <div className={`
        fixed md:sticky top-0 left-0 h-[100dvh] w-[280px] bg-white z-50 flex flex-col shadow-2xl md:shadow-none
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        
        {/* Navy Header Section */}
        <div className="relative bg-gradient-to-b from-[#0A1C3A] to-[#081B3D] pb-6 pt-12 px-6 rounded-br-[40px] overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
          
          <button onClick={onClose} className="md:hidden absolute top-4 right-4 text-white/70 hover:text-white">
            <X className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-2 mb-8 relative z-10">
            <img src="/favicon.png" alt="Cresoa" className="w-8 h-8 object-contain brightness-0 invert" />
            <span className="text-white font-extrabold text-xl tracking-tight">Cresoa</span>
          </div>

          <div className="relative z-10 flex items-center justify-between bg-white/10 rounded-2xl p-3 border border-white/10 cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center flex-shrink-0">
                <Store className="w-5 h-5 text-[#081B3D]" />
              </div>
              <div className="flex flex-col">
                <span className="text-white font-bold text-sm line-clamp-1">{business.name}</span>
                <span className="text-blue-200 text-[11px] font-medium capitalize">{business.sector}</span>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-white/70" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link 
                key={item.name} 
                href={item.path}
                onClick={onClose}
                className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-200 ${
                  isActive 
                    ? 'bg-blue-50 text-[#081B3D] font-bold' 
                    : 'text-gray-500 font-semibold hover:bg-gray-50 hover:text-[#081B3D]'
                }`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? 'text-[#081B3D]' : 'text-gray-400'}`} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-[15px]">{item.name}</span>
                {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#081B3D]"></div>}
              </Link>
            );
          })}

          <div className="h-[1px] bg-gray-100 my-4 mx-4"></div>

          {bottomItems.map((item) => (
            <Link 
              key={item.name} 
              href={item.path}
              onClick={onClose}
              className="flex items-center gap-4 px-4 py-3.5 rounded-2xl text-gray-500 font-semibold hover:bg-gray-50 hover:text-[#081B3D] transition-all"
            >
              <item.icon className="w-5 h-5 text-gray-400" strokeWidth={2} />
              <span className="text-[15px]">{item.name}</span>
            </Link>
          ))}

          <button 
            onClick={handleLogout}
            className="flex items-center gap-4 px-4 py-3.5 rounded-2xl text-red-500 font-semibold hover:bg-red-50 transition-all mt-1"
          >
            <LogOut className="w-5 h-5 text-red-400" strokeWidth={2} />
            <span className="text-[15px]">Log Out</span>
          </button>
        </div>

        <div className="p-4 mt-auto">
          <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-blue-50 relative overflow-hidden flex items-center justify-between cursor-pointer">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Crown className="w-4 h-4 text-[#F5A623]" />
                <span className="font-extrabold text-[#081B3D] text-sm">Cresoa Pro</span>
              </div>
              <p className="text-gray-500 text-[11px] font-medium leading-tight">Grow your business<br/>further</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm">
              <ChevronDown className="w-4 h-4 text-[#081B3D] -rotate-90" />
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
