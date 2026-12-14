'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardRoute } from '../../lib/roleRouter';
import { Loader2, ShieldCheck } from 'lucide-react';

/**
 * /dashboard — Role-aware redirect hub.
 * Reads authenticated user's BACKEND role and redirects to correct dashboard.
 */
export default function DashboardIndexPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (user) {
      router.replace(getDashboardRoute(user.role));
    }
  }, [user, isAuthenticated, isLoading, router]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 text-emerald-600 animate-pulse" />
        </div>
        <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          Loading your dashboard...
        </div>
      </div>
    </div>
  );
}
