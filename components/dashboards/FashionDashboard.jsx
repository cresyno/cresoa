'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { 
  ChevronDown, Wallet, ShoppingBag, Plus, User, Box, ArrowRight, 
  Calendar, ClipboardList, Scissors, AlertCircle, Bell
} from 'lucide-react';

export default function FashionDashboard() {
  const router = useRouter();
  const params = useParams();
  const sector = params.sector;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [greeting, setGreeting] = useState('Good morning');

  useEffect(() => {
    // Dynamic Greeting based on time
    const hour = new Date().getHours();
    if (hour >= 12 && hour < 17) setGreeting('Good afternoon');
    else if (hour >= 17) setGreeting('Good evening');

    const fetchDashboard = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          router.replace('/login');
          return;
        }

        const res = await fetch('/api/dashboard/stats', {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        
        const result = await res.json();
        
        if (!res.ok) throw new Error(result.error || 'Failed to load dashboard');
        
        setData(result.data);
      } catch (err) {
        console.error("Dashboard Error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [router]);

  const formatNaira = (amount) => {
    return '₦' + Number(amount || 0).toLocaleString('en-NG');
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#081B3D] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-[#081B3D] font-bold text-sm">Loading your data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center">
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-xl font-extrabold text-[#081B3D] mb-2">Failed to load dashboard</h2>
        <p className="text-gray-500 text-sm mb-6">{error}</p>
        <button onClick={() => window.location.reload()} className="bg-[#081B3D] text-white font-bold py-3 px-8 rounded-full">
          Try Again
        </button>
      </div>
    );
  }

  // Calculate chart heights based on real data
  const chartData = data?.chartData || [0,0,0,0,0,0,0];
  const maxSale = Math.max(...chartData, 1); // Use 1 to avoid division by zero

  // Fallback name for greeting
  const displayName = data?.businessName ? data.businessName.split(' ')[0] : 'Partner';

  return (
    <div className="px-5 pt-2 pb-10 max-w-lg mx-auto font-sans">
      
      <div className="mb-6">
        <h1 className="text-[28px] font-extrabold text-[#081B3D] leading-tight mb-1 tracking-tight">
          {greeting}, {displayName}!
        </h1>
        <button className="flex items-center gap-1.5 text-gray-500 font-bold text-[13px] hover:text-[#081B3D] transition-colors">
          Fashion & Tailoring <ChevronDown className="w-4 h-4" strokeWidth={2.5} />
        </button>
      </div>

      <div className="relative bg-gradient-to-br from-[#0A1C3A] to-[#102a5c] rounded-[28px] p-6 shadow-[0_12px_40px_rgba(8,27,61,0.25)] overflow-hidden mb-8">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl translate-x-10 -translate-y-10 pointer-events-none"></div>

        <div className="flex justify-between items-start mb-5 relative z-10">
          <button className="bg-white/10 backdrop-blur-md rounded-full px-3.5 py-2 flex items-center gap-2 border border-white/10 text-white hover:bg-white/20 transition-colors">
            <Calendar className="w-3.5 h-3.5" />
            <span className="text-xs font-bold">This month</span>
            <ChevronDown className="w-3 h-3" strokeWidth={3} />
          </button>
          
          {/* DYNAMIC CHART */}
          <div className="flex items-end gap-1.5 h-12 relative">
            {chartData.map((amount, index) => {
              // Calculate height percentage (min 10% so it's always visible)
              const heightPercent = amount > 0 ? Math.max((amount / maxSale) * 100, 15) : 10;
              return (
                <div 
                  key={index}
                  className={`w-2.5 rounded-t-sm ${amount > 0 ? 'bg-[#00A651] shadow-[0_0_15px_rgba(0,166,81,0.5)]' : 'bg-white/20'}`}
                  style={{ height: `${heightPercent}%` }}
                ></div>
              );
            })}
            
            {data?.growth > 0 && (
              <svg className="absolute right-6 -top-2 w-14 h-14 text-[#F5A623] drop-shadow-lg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            )}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-blue-200/80 text-[13px] font-bold tracking-wide uppercase mb-1">Sales collected</p>
          <h2 className="text-white text-[40px] font-extrabold tracking-tight mb-3 leading-none">
            {formatNaira(data?.sales)}
          </h2>
          
          <div className="flex items-center gap-2.5 mb-6">
            <div className={`text-white text-xs font-extrabold px-2.5 py-1 rounded-md flex items-center gap-1 shadow-sm ${data?.growth >= 0 ? 'bg-[#00A651]' : 'bg-red-500'}`}>
              {data?.growth >= 0 ? '↑' : '↓'} {Math.abs(data?.growth || 0)}%
            </div>
            <span className="text-blue-200/80 text-xs font-semibold">vs last month</span>
          </div>

          <div className="h-[1px] bg-white/10 w-full mb-5"></div>

          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/10">
                <Wallet className="w-5 h-5 text-white" strokeWidth={2} />
              </div>
              <div>
                <p className="text-blue-200/80 text-[11px] font-bold uppercase tracking-wider mb-0.5">Outstanding</p>
                <p className="text-white font-extrabold text-[15px]">{formatNaira(data?.outstanding)}</p>
              </div>
            </div>
            
            <div className="w-[1px] h-8 bg-white/10"></div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/10">
                <ShoppingBag className="w-5 h-5 text-white" strokeWidth={2} />
              </div>
              <div>
                <p className="text-blue-200/80 text-[11px] font-bold uppercase tracking-wider mb-0.5">Orders</p>
                <p className="text-white font-extrabold text-[15px]">{data?.totalOrders || 0}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-extrabold text-[#081B3D] text-[17px]">Quick actions</h3>
          <button className="text-[#081B3D] font-bold text-xs flex items-center gap-1 hover:underline">
            See all <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        
        <div className="grid grid-cols-4 gap-3">
          <button onClick={() => router.push(`/dashboard/${sector}/orders/new`)} className="bg-white rounded-[20px] py-4 flex flex-col items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 active:scale-95 transition-all group">
            <div className="w-11 h-11 bg-blue-50 rounded-full flex items-center justify-center mb-2 group-hover:bg-blue-100 transition-colors">
              <Plus className="w-5 h-5 text-[#081B3D]" strokeWidth={2.5} />
            </div>
            <span className="text-[11px] font-extrabold text-[#081B3D] text-center leading-tight">New<br/>Order</span>
          </button>
          
          <button onClick={() => router.push(`/dashboard/${sector}/payments/new`)} className="bg-white rounded-[20px] py-4 flex flex-col items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 active:scale-95 transition-all group">
            <div className="w-11 h-11 bg-yellow-50 rounded-full flex items-center justify-center mb-2 group-hover:bg-yellow-100 transition-colors">
              <Wallet className="w-5 h-5 text-[#F5A623]" strokeWidth={2.5} />
            </div>
            <span className="text-[11px] font-extrabold text-[#081B3D] text-center leading-tight">Payment</span>
          </button>

          <button onClick={() => router.push(`/dashboard/${sector}/customers/new`)} className="bg-white rounded-[20px] py-4 flex flex-col items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 active:scale-95 transition-all group">
            <div className="w-11 h-11 bg-green-50 rounded-full flex items-center justify-center mb-2 group-hover:bg-green-100 transition-colors">
              <User className="w-5 h-5 text-[#00A651]" strokeWidth={2.5} />
            </div>
            <span className="text-[11px] font-extrabold text-[#081B3D] text-center leading-tight">Customer</span>
          </button>

          <button onClick={() => router.push(`/dashboard/${sector}/inventory/new`)} className="bg-white rounded-[20px] py-4 flex flex-col items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 active:scale-95 transition-all group">
            <div className="w-11 h-11 bg-indigo-50 rounded-full flex items-center justify-center mb-2 group-hover:bg-indigo-100 transition-colors">
              <Box className="w-5 h-5 text-indigo-600" strokeWidth={2.5} />
            </div>
            <span className="text-[11px] font-extrabold text-[#081B3D] text-center leading-tight">Add<br/>Item</span>
          </button>
        </div>
      </div>

      <div className="mb-8">
        <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-50 flex justify-between items-center">
            <div>
              <h3 className="font-extrabold text-[#081B3D] text-[16px] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#081B3D]" strokeWidth={2.5} /> Needs your attention
              </h3>
              <p className="text-gray-500 text-xs font-semibold mt-1 ml-6">Keep important tasks moving.</p>
            </div>
            <button className="text-[#081B3D] font-bold text-xs flex items-center gap-1 hover:underline">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          
          <div className="flex flex-col">
            <div onClick={() => router.push(`/dashboard/${sector}/orders?filter=overdue`)} className="flex items-center justify-between p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-[#FFF4E5] rounded-full flex items-center justify-center flex-shrink-0">
                  <Wallet className="w-5 h-5 text-[#F5A623]" strokeWidth={2.5} />
                </div>
                <div>
                  <h4 className="font-extrabold text-[#081B3D] text-sm">Overdue payments</h4>
                  <p className="text-gray-500 text-xs font-medium mt-0.5">Follow up on outstanding balances</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className={`min-w-[24px] h-6 rounded-full flex items-center justify-center font-bold text-xs px-1.5 ${data?.overdueCount > 0 ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400'}`}>
                  {data?.overdueCount || 0}
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300" />
              </div>
            </div>

            <div onClick={() => router.push(`/dashboard/${sector}/orders?filter=production`)} className="flex items-center justify-between p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0">
                  <Scissors className="w-5 h-5 text-blue-500" strokeWidth={2.5} />
                </div>
                <div>
                  <h4 className="font-extrabold text-[#081B3D] text-sm">Production updates</h4>
                  <p className="text-gray-500 text-xs font-medium mt-0.5">{data?.productionCount || 0} orders ready for next stage</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className={`min-w-[24px] h-6 rounded-full flex items-center justify-center font-bold text-xs px-1.5 ${data?.productionCount > 0 ? 'bg-blue-50 text-blue-500' : 'bg-gray-100 text-gray-400'}`}>
                  {data?.productionCount || 0}
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300" />
              </div>
            </div>

            <div onClick={() => router.push(`/dashboard/${sector}/inventory?filter=low-stock`)} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center flex-shrink-0">
                  <Box className="w-5 h-5 text-green-500" strokeWidth={2.5} />
                </div>
                <div>
                  <h4 className="font-extrabold text-[#081B3D] text-sm">Low-stock materials</h4>
                  <p className="text-gray-500 text-xs font-medium mt-0.5">Check supplies that need replenishing</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="min-w-[24px] h-6 rounded-full flex items-center justify-center font-bold text-xs px-1.5 bg-gray-100 text-gray-400">
                  0
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 p-5">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-extrabold text-[#081B3D] text-[16px] flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#081B3D]" strokeWidth={2.5} /> Orders in progress
              </h3>
              <p className="text-gray-500 text-xs font-semibold mt-1 ml-6">Track ongoing orders.</p>
            </div>
            <button onClick={() => router.push(`/dashboard/${sector}/orders`)} className="text-[#081B3D] font-bold text-xs flex items-center gap-1 hover:underline">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {data?.latestOrder ? (
            <div onClick={() => router.push(`/dashboard/${sector}/orders/view?id=${data.latestOrder.id}`)} className="bg-[#F8FAFC] hover:bg-gray-100 transition-colors cursor-pointer rounded-[16px] p-4 flex items-center gap-4 border border-gray-100">
              <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <ShoppingBag className="w-7 h-7 text-blue-600" strokeWidth={1.5} />
              </div>
              
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1.5">
                  <h4 className="font-extrabold text-[#081B3D] text-[14px] line-clamp-1">{data.latestOrder.title}</h4>
                  <div className="bg-blue-100 text-blue-700 text-[10px] font-extrabold px-2.5 py-1 rounded-md capitalize">
                    {data.latestOrder.current_status}
                  </div>
                </div>
                <p className="text-gray-500 text-[11px] font-bold mb-3">
                  {data.latestOrder.customers?.name || 'Walk-in'} • Due {data.latestOrder.due_date ? new Date(data.latestOrder.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'N/A'}
                </p>
                
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-[#081B3D] to-[#102a5c] rounded-full" 
                      style={{ width: `${Math.min(100, (Number(data.latestOrder.amount_paid || 0) / Number(data.latestOrder.price || 1)) * 100)}%` }}
                    ></div>
                  </div>
                  <span className="text-[11px] font-extrabold text-[#081B3D]">
                    {Math.round(Math.min(100, (Number(data.latestOrder.amount_paid || 0) / Number(data.latestOrder.price || 1)) * 100))}%
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <ShoppingBag className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-gray-500">No active orders right now.</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
