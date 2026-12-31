import GroupsListClient from './GroupsListClient';

export function generateStaticParams() {
  return [{ sector: 'fashion' }, { sector: 'repairs' }, { sector: 'printing' }];
}

export default function GroupsPage() {
  return <GroupsListClient />;
}
