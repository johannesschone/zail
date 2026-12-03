'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MyRegattasPage from '../my-regattas/page';

export default function RcoRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/my-regattas');
  }, [router]);

  return <MyRegattasPage />;
}
