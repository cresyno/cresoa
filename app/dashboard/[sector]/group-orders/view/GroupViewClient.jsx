'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../../lib/supabaseClient';
import { ArrowLeft, ChevronRight, Phone, MessageCircle, Loader2 } from 'lucide-react';

const naira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');
const owed = (o) => Math.max(0, Number(o.price || 0) - Number(o.amount_paid || 0));
const card = 'bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100';
const pill = 'flex-1 flex items-center justify-center gap-2 py-3 rounded-full text-[13px] font-bold';

export default function GroupViewClient() {
  const router = useRouter();
  const { sector } = useParams();
  const id = useSearchParams().get('id');
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return router.push('/login');
        const res = await fetch(`/api/groups?id=${id}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
        const result = await res.json();
        if (result.success) setData(result);
        else setFailed(true);
      } catch {
        setFailed(true);
      }
    })();
  }, [id]);

  if (failed) return <p className="pt-16 text-center text-[#081B3D] font-bold">We could not load this group.</p>;
  if (!data) return <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-8 h-8 text-[#081B3D] animate-spin" /></div>;

  const { group, members } = data;
  const total = members.reduce((t, o) => t + Number(o.price || 0), 0);
  const balance = members.reduce((t, o) => t + owed(o), 0);
  const phone = group.coordinator?.phone?.replace(/\D/g, '');

  return (
    <div className="px-5 pt-2 pb-24 max-w-lg mx-auto font-sans">
      <button onClick={() => router.push(`/dashboard/${sector}/group-orders`)} className="flex items-center gap-2 text-gray-500 text-[13px] font-bold mb-4">
        <ArrowLeft className="w-4 h-4" /> Groups
      </button>
      <h1 className="text-[28px] font-extrabold text-[#081B3D] leading-tight">{group.group_name}</h1>
      <p className="text-gray-500 text-[13px] font-medium mb-5">
        Coordinator: {group.coordinator?.name || 'None'}
        {group.due_date && ` • Due ${new Date(group.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`}
      </p>

      <div className="rounded-[24px] bg-[#081B3D] text-white p-5 mb-4">
        <p className="text-[11px] font-bold uppercase opacity-70">Outstanding</p>
        <p className="text-[32px] font-extrabold leading-tight mb-3">{naira(balance)}</p>
        <p className="text-[12px] font-bold opacity-80">Collected {naira(total - balance)} of {naira(total)}</p>
      </div>

      {phone && (
        <div className="flex gap-3 mb-6">
          <a href={`tel:${phone}`} className={`${pill} bg-white border border-gray-200 text-[#081B3D]`}><Phone className="w-4 h-4" /> Call</a>
          <a href={`https://wa.me/${phone.replace(/^0/, '234')}`} target="_blank" rel="noreferrer" className={`${pill} bg-green-600 text-white`}><MessageCircle className="w-4 h-4" /> WhatsApp</a>
        </div>
      )}

      <div className="flex justify-between items-center mb-3">
        <h2 className="text-[#081B3D] font-extrabold">Members ({members.length})</h2>
        <button onClick={() => router.push(`/dashboard/groups/${group.id}`)} className="text-[13px] font-bold text-[#081B3D] underline">Manage members</button>
      </div>

      <div className="flex flex-col gap-3">
        {members.length === 0 && <p className="text-center text-gray-500 text-sm py-8">No members yet.</p>}
        {members.map((o) => (
          <div key={o.id} onClick={() => router.push(`/dashboard/${sector}/orders/view?id=${o.id}`)} className={`${card} flex justify-between items-center gap-3 cursor-pointer active:scale-[0.98] transition-transform`}>
            <div className="min-w-0">
              <h3 className="text-[#081B3D] font-extrabold text-[15px] truncate">{o.customer?.name || 'Unnamed'}</h3>
              <p className="text-gray-500 text-[12px] font-medium truncate">{o.title} • {o.current_status}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <span className={`font-extrabold text-[14px] ${owed(o) ? 'text-[#081B3D]' : 'text-green-600'}`}>{owed(o) ? naira(owed(o)) : 'Paid'}</span>
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
