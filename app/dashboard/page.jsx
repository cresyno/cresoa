'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';

export default function DashboardRouter() {
  const router = useRouter();

  useEffect(() => {
    const routeUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.replace('/login');
        return;
      }

      const { data: business } = await supabase
        .from('businesses')
        .select('sector')
        .eq('owner_id', session.user.id)
        .single();

      if (business && business.sector) {
        // Clean the string so 'Fashion & tailoring' becomes 'fashion'
        const cleanSector = business.sector.toLowerCase().replace(' & tailoring', '').trim();
        router.replace(`/dashboard/${cleanSector}`);
      } else {
        router.replace('/setup');
      }
    };

    routeUser();
  }, [router]);

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] flex flex-col items-center justify-center">
      <div className="w-10 h-10 border-4 border-[#081B3D] border-t-transparent rounded-full animate-spin mb-4"></div>
      <p className="text-[#081B3D] font-bold text-sm">Loading your workspace...</p>
    </div>
  );
}
