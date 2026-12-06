'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bars, Bell, Xmark } from '@gravity-ui/icons';
import { useAuth } from '../../contexts/AuthContext';

export default function DashboardShell({
  title,
  roleLabel,
  navItems,
  activeTab,
  onSelectTab,
  children,
}) {
  const { user, signOut, unreadNotifications } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between sticky top-0 z-30 no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            aria-label="Toggle dashboard menu"
            className="p-2 rounded-lg border border-slate-200 text-slate-700"
          >
            {sidebarOpen ? <Xmark className="w-4 h-4" /> : <Bars className="w-4 h-4" />}
          </button>
          <Link href="/" className="text-base font-bold text-slate-900 whitespace-nowrap">
            Health Care
          </Link>
        </div>
        <button
          type="button"
          onClick={() => onSelectTab('notifications')}
          className="relative p-2 text-slate-600"
          aria-label="View notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadNotifications > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-teal-600" />
          )}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-64 bg-white border-r border-slate-200 shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto no-print`}
      >
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div>
            <Link href="/" className="text-lg font-bold tracking-tight text-slate-900 block">
              Health Care
            </Link>
            <p className="text-xs text-slate-500 mt-0.5">{roleLabel}</p>
          </div>
        </div>

        <nav className="p-4 space-y-1" aria-label="Dashboard sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 border border-teal-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {Icon && <Icon className="w-4 h-4 shrink-0" />}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="text-xs font-mono-tabular px-1.5 py-0.5 rounded bg-teal-700 text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 mt-auto border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-slate-900 truncate">{user?.name}</p>
            <p className="text-slate-500 truncate">{user?.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/doctors"
              className="flex-1 text-center px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
          <p className="text-[11px] text-slate-400">Developed by Mohammad Arman</p>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4 no-print">
          <div>
            <p className="text-xs text-slate-500">
              {roleLabel} / {navItems.find((i) => i.id === activeTab)?.label || title}
            </p>
            <h1 className="text-lg font-semibold text-slate-900 mt-0.5">{title}</h1>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            {navItems.some((i) => i.id === 'notifications') && (
              <button
                type="button"
                onClick={() => onSelectTab('notifications')}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Notifications</span>
                {unreadNotifications > 0 && (
                  <span className="font-mono-tabular text-teal-700 font-semibold">
                    ({unreadNotifications})
                  </span>
                )}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
