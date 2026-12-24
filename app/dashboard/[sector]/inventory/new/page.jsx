import NewItemClient from './NewItemClient';

export function generateStaticParams() {
  return [
    { sector: 'fashion' },
    { sector: 'repairs' },
    { sector: 'printing' },
  ];
}

export default function NewItemPage() {
  return <NewItemClient />;
}
