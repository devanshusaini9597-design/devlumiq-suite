'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Newspaper, Layout } from 'lucide-react';

export default function AdminChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.replace('/admin/login');
  };

  const item = (href: string, label: string, Icon: typeof Layout) => {
    const on = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        href={href}
        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${
          on ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-50'
        }`}
      >
        <Icon className="w-4 h-4" />
        {label}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-100 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1">
          {item('/admin/site', 'Landing page', Layout)}
          {item('/admin/blog', 'Blog', Newspaper)}
        </div>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" rel="noreferrer" className="text-sm text-slate-500 hover:text-slate-800">
            View site
          </a>
          <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
