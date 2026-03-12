'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useUser from '../../services/hooks/useUser';
import { ImportListResponse, ImportError, FetchError } from '../../types/api';

interface ImportApiResponse {
  ok: boolean;
  json: () => Promise<ImportListResponse | ImportError>;
  status: number;
}

export default function SharedPage({
  params
}: {
  params: Promise<{ shareableLink: string }>
}) {
  const resolvedParams = use<{ shareableLink: string }>(params);
  const shareableLink = resolvedParams.shareableLink;
  const { user, loading: userLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    async function importList() {
      if (!user?.privateId) return;
      try {
        const res = await fetch('http://localhost:3001/lists/import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            privateId: user.privateId,
            shareableLink
          })
        }) as ImportApiResponse;
        
        if (res.ok) {
          const data = await res.json() as ImportListResponse;
          console.log('List imported:', data.list);
          router.push('/');
        } else {
          const errorData = await res.json() as ImportError;
          console.error('Failed to import public list:', errorData.error);
        }
      } catch (error: unknown) {
        if (error instanceof Error) {
          console.error('Error importing public list:', error.message);
        } else {
          const fetchError = error as FetchError;
          console.error('API Error:', fetchError.message || 'Unknown error');
        }
      }
    }

    if (!userLoading && user) {
      importList();
    }
  }, [user, userLoading, shareableLink, router]);

  return <div>Importing public list...</div>;
}

export const runtime = 'edge';
