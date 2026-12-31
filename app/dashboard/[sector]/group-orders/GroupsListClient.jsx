'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../../lib/supabaseClient';
import { Search, Plus, ChevronRight, Users, Clock, Wallet, Loader2 } from 'lucide-react';

const naira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');
const card = 'bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100';

export default function GroupsListClient() {
  const router = useRouter();
  const { sector } = useParams();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState('');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('All Groups');

  const load = async () => {
    setLoading(true);
    setProblem('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return router.push('/login');
      const res = await fetch('/api/groups', { headers: { Authorization: `Bearer ${session.access_token}` } });
      const result = await res.json();
      if (result.success) setGroups(result.groups);
      else setProblem(result.error === 'PLAN_LOCKED' ? 'locked' : 'failed');
    } catch {
      setProblem('failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#081B3D] animate-spin mb-4" />
        <p className="text-[#081B3D] font-bold text-sm">Loading groups...</p>
      </div>
    );
  }

  if (problem) {
    const locked = problem === 'locked';
    return (
      <div className="px-5 pt-10 max-w-lg mx-auto text-center">
        <p className="text-[#081B3D] font-bold mb-4">
          {locked ? 'Group orders are not included in your current plan.' : 'We could not load your groups.'}
        </p>
        <button onClick={() => (locked ? router.push(`/dashboard/${sector}/billing`) : load())}
          className="bg-[#081B3D] text-white px-6 py-3 rounded-full text-[13px] font-bold">
          {locked ? 'View plans' : 'Try again'}
        </button>
      </div>
    );
  }

  const active = groups.filter((g) => g.stage !== 'Completed').length;
  const owed = groups.reduce((t, g) => t + g.balance, 0);
  const q = query.trim().toLowerCase();
  const shown = groups.filter((g) =>
    (tab === 'All Groups' || (tab === 'Completed') === (g.stage === 'Completed')) &&
    (!q || `${g.group_name} ${g.coordinator?.name || ''}`.toLowerCase().includes(q)));

  const stats = [
    [Users, groups.length, 'Groups', 'bg-blue-50 text-blue-600'],
    [Clock, active, 'Active', 'bg-green-50 text-green-600'],
    [Wallet, naira(owed), 'Owed', 'bg-red-50 text-red-600'],
  ];

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans min-h-full">
      <div className="flex justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="text-[32px] font-extrabold text-[#081B3D] tracking-tight leading-none mb-1">Groups</h1>
          <p className="text-gray-500 text-[13px] font-medium">Manage your group orders</p>
        </div>
        <button onClick={() => router.push('/dashboard/groups/new')}
          className="bg-[#081B3D] text-white px-4 py-3 rounded-full flex items-center gap-2 shadow-lg active:scale-95 transition-transform">
          <Plus className="w-5 h-5" strokeWidth={2.5} />
          <span className="text-[13px] font-bold">New Group</span>
        </button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search groups or coordinators"
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white border border-gray-200 text-[#081B3D] placeholder:text-gray-400 font-semibold focus:outline-none focus:border-[#081B3D] shadow-sm" />
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        {stats.map(([Icon, value, label, tone]) => (
          <div key={label} className="bg-white rounded-2xl p-3 flex flex-col items-center shadow-sm border border-gray-100">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 ${tone}`}>
              <Icon className="w-4 h-4" />
            </div>
            <span className="text-[#081B3D] font-extrabold text-[15px] break-all text-center">{value}</span>
            <span className="text-gray-500 text-[10px] font-bold uppercase">{label}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
        {['All Groups', 'Active', 'Completed'].map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`whitespace-nowrap px-5 py-2.5 rounded-full text-[13px] font-bold ${tab === t ? 'bg-[#081B3D] text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        {shown.length === 0 && (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-[#081B3D] font-bold">No groups found</h3>
          </div>
        )}
        {shown.map((g) => (
          <div key={g.id} onClick={() => router.push(`/dashboard/${sector}/group-orders/view?id=${g.id}`)}
            className={`${card} active:scale-[0.98] transition-transform cursor-pointer`}>
            <div className="flex justify-between items-start gap-2 mb-3">
              <div className="min-w-0">
                <h3 className="text-[#081B3D] font-extrabold text-[15px] truncate">{g.group_name}</h3>
                <p className="text-gray-500 text-[12px] font-medium truncate">
                  {g.members} {g.members === 1 ? 'member' : 'members'} • {g.coordinator?.name || 'No coordinator'}
                </p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold ${g.stage === 'Completed' ? 'bg-gray-100 text-gray-600' : 'bg-blue-100 text-blue-700'}`}>{g.stage}</span>
                <ChevronRight className="w-4 h-4 text-gray-300" />
              </div>
            </div>
            <div className="flex justify-between items-end border-t border-gray-50 pt-3">
              <div>
                <p className="text-gray-400 text-[10px] font-bold uppercase">Outstanding Balance</p>
                <p className={`font-extrabold text-[16px] ${g.balance ? 'text-[#081B3D]' : 'text-green-600'}`}>{naira(g.balance)}</p>
              </div>
              <p className="text-[10px] font-bold text-gray-400 text-right">
                {g.delivered}/{g.members} delivered
                {g.due_date && <><br />Due {new Date(g.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</>}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
