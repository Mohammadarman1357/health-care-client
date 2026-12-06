'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingCardsSkeleton } from '../../components/ui/Primitives';

export default function DashboardRedirectPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login?redirect=/dashboard');
      return;
    }
    if (user.role === 'admin') {
      router.replace('/dashboard/admin');
    } else if (user.role === 'doctor') {
      router.replace('/dashboard/doctor');
    } else {
      router.replace('/dashboard/patient');
    }
  }, [user, isLoading, router]);

  return (
    <div className="min-h-screen bg-slate-50 p-8 max-w-5xl mx-auto">
      <LoadingCardsSkeleton count={3} />
    </div>
  );
}
