import React, { useEffect, useState } from 'react';
import { PORTAL_CONFIG } from '../utils/auth';
import { ShieldAlert, Lock, ArrowRight, ArrowLeft } from 'lucide-react';

export default function UnauthorizedView({
  currentUser,
  targetRole,
  reason,
  redirectTo,
  redirectLabel,
  onNavigate
}) {
  const [secondsLeft, setSecondsLeft] = useState(3);

  useEffect(() => {
    setSecondsLeft(3);
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);

    const timer = setTimeout(() => {
      onNavigate(redirectTo, { replace: true });
    }, 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [redirectTo, onNavigate]);

  const ownPortalPath = currentUser ? PORTAL_CONFIG[currentUser.role]?.portalPath : '/';

  return (
    <div className="max-w-lg mx-auto py-10 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-rose-200 dark:border-rose-900/70 shadow-xl overflow-hidden">
        <div className="p-6 sm:p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-xs">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-xs font-mono font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>403 • UNAUTHORIZED ACCESS</span>
          </div>

          <h1 className="font-display font-black text-2xl text-slate-900 dark:text-white">
            Access Denied to {targetRole} Portal
          </h1>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {reason ||
              `Your current session (${currentUser?.role || 'Guest'}) is not authorized to access the ${targetRole} Portal.`}
          </p>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 font-mono">
            Redirecting to <strong>{redirectLabel}</strong> ({redirectTo}) in{' '}
            <span className="font-bold text-rose-600 dark:text-rose-400">{secondsLeft}s</span>...
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <button
              onClick={() => onNavigate(redirectTo, { replace: true })}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-sm"
            >
              <span>Go to {redirectLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {currentUser && ownPortalPath && (
              <button
                onClick={() => onNavigate(ownPortalPath, { replace: true })}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to {currentUser.role} Portal</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
