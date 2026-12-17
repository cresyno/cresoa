'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../lib/supabaseClient';
import { Menu, Bell, Home, ClipboardList, Users, MoreHorizontal } from 'lucide-react';
import Sidebar from '../../../components/Sidebar';

export default function SectorLayout({ children }) {
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  
  const sector = params.sector; 
  
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [businessName, setBusinessName] = useState('');

  useEffect(() => {
    const checkAccess = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/login');
        return;
      }

      const { data: business } = await supabase
        .from('businesses')
        .select('name, sector')
        .eq('owner_id', session.user.id)
        .single();

      if (!business) {
        router.replace('/setup');
        return;
      }

      setBusinessName(business.name);

      // Clean the string to ensure 'Fashion & tailoring' matches 'fashion'
      const dbSector = business.sector.toLowerCase().replace(' & tailoring', '').trim();
      const urlSector = sector.toLowerCase().trim();

      if (dbSector !== urlSector) {
        router.replace('/dashboard'); 
        return;
      }

      setIsAuthorized(true);
    };

    checkAccess();
  }, [router, sector]);

  if (!isAuthorized) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#F8FAFC] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#081B3D] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-[#081B3D] font-bold text-sm">Verifying workspace...</p>
      </div>
    );
  }

  // ─── NAVIGATION VISIBILITY LOGIC ───
  // We explicitly define the main pages where the bottom nav SHOULD appear.
  const mainPages = [
    `/dashboard/${sector}`,
    `/dashboard/${sector}/orders`,
    `/dashboard/${sector}/customers`,
    `/dashboard/${sector}/inventory`,
    `/dashboard/${sector}/group-orders`,
    `/dashboard/${sector}/payments`,
  ];

  // If the current path is exactly one of the main pages, show the nav.
  // If it's a sub-route (like /new or /[id]), hide it.
  const isMainPage = mainPages.includes(pathname);

  const bottomNavItems = [
    { name: 'Home', icon: Home, path: `/dashboard/${sector}` },
    { name: 'Orders', icon: ClipboardList, path: `/dashboard/${sector}/orders` },
    { name: 'Customers', icon: Users, path: `/dashboard/${sector}/customers` },
  ];

  return (
    <div className="flex h-[100dvh] w-full bg-[#F8FAFC] overflow-hidden font-sans">
      
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} sector={sector} businessName={businessName} />

      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        
        {/* Top Bar (Always Visible) */}
        <header className="flex items-center justify-between px-5 py-4 bg-[#F8FAFC] z-20">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-full hover:bg-gray-200 transition-colors"
            >
              <Menu className="w-6 h-6 text-[#081B3D]" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center relative">
              <Bell className="w-5 h-5 text-[#081B3D]" />
              {/* Notification dot can be added conditionally later */}
            </button>
            <div className="w-10 h-10 bg-[#081B3D] rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm uppercase">
              {businessName ? businessName.charAt(0) : 'U'}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        {/* Adjust padding based on whether the bottom nav is showing */}
        <main className={`flex-1 overflow-y-auto ${isMainPage ? 'pb-24' : 'pb-6'} md:pb-6`}>
          {children}
        </main>
      </div>

      {/* Floating Bottom Nav (ONLY on Main Pages) */}
      {isMainPage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm z-30 md:hidden">
          <div className="bg-white rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-gray-100 flex justify-between items-center px-2 py-2">
            {bottomNavItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={`flex flex-col items-center justify-center w-[72px] h-[60px] rounded-full transition-all duration-300 ${
                    isActive ? 'bg-[#081B3D] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  <item.icon className={`w-5 h-5 mb-1 ${isActive ? 'text-white' : 'text-gray-400'}`} strokeWidth={isActive ? 2.5 : 2} />
                  <span className={`text-[10px] font-bold ${isActive ? 'text-white' : 'text-gray-500'}`}>
                    {item.name}
                  </span>
                </Link>
              );
            })}
            
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="flex flex-col items-center justify-center w-[72px] h-[60px] rounded-full transition-all duration-300 text-gray-500 hover:bg-gray-50"
            >
              <MoreHorizontal className="w-5 h-5 mb-1 text-gray-400" strokeWidth={2} />
              <span className="text-[10px] font-bold text-gray-500">More</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
