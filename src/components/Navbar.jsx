import React, { useState } from 'react';
import logo from '../assets/logo.png';

export default function Navbar({ user, onLogout }) {
  const [imgError, setImgError] = useState(false);
  const initial = (user?.email?.[0] || 'U').toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {!imgError ? (
            <img
              src={logo}
              alt="Sales Entry Portal logo"
              onError={() => setImgError(true)}
              className="h-9 w-9 shrink-0 rounded-xl object-contain bg-white border border-slate-200/80 p-0.5 shadow-xs"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-sm shadow-indigo-500/30">
              S
            </div>
          )}

          <div className="truncate">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
              BPN AgroSoft
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block">Daily Weight &amp; Revenue Ledger</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3 py-1 bg-slate-100/80 border border-slate-200/70 rounded-full">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-semibold">
              {initial}
            </span>
            <span className="text-xs font-medium text-slate-700 max-w-[180px] truncate">
              {user.email}
            </span>
            {user.isDemo && (
              <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                Demo
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-red-600 bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-xl transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span className="hidden xs:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}