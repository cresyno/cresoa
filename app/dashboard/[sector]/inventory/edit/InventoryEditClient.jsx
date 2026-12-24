'use client';

import { useSearchParams } from 'next/navigation';
import ItemForm from '../../../../../components/inventory/ItemForm';

export default function InventoryEditClient() {
  const searchParams = useSearchParams();
  const itemId = searchParams.get('id');
  return <ItemForm mode="edit" itemId={itemId} />;
}
