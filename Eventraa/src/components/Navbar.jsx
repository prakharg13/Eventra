import React from 'react';
import { useApp } from '../context/AppContext';
import EventraLogo from './EventraLogo';
import { ROLES, PORTAL_CONFIG, getDisplayName, getDisplayAvatar } from '../utils/auth';
import {
  GraduationCap,
  Briefcase,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  LogOut,
  Lock
} from 'lucide-react';

const ROLE_BADGES = {
  [ROLES.STUDENT]: {
    label: 'Student Portal',
    icon: GraduationCap,
    pillClass: 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/25'
  },
  [ROLES.ORGANIZER]: {
    label: 'Organizer Portal',
    icon: Briefcase,
    pillClass: 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-cyan-500/25'
  },
  [ROLES.ADMIN]: {
    label: 'Admin Portal',
    icon: ShieldCheck,
    pillClass: 'bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-md shadow-fuchsia-500/25'
  }
};

export default function Navbar({ currentPath = '/', onNavigate }) {
  const {
    currentUser,
    logout,
    theme,
    toggleTheme
  } = useApp();

  const activeBadge = currentUser ? ROLE_BADGES[currentUser.role] : null;
  const ActiveIcon = activeBadge?.icon;

  const handleLogout = () => {
    const returnPath = currentUser ? PORTAL_CONFIG[currentUser.role]?.loginPath || '/' : '/';
    logout();
    onNavigate(returnPath, { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <button
          type="button"
          onClick={() =>
            onNavigate(currentUser ? PORTAL_CONFIG[currentUser.role]?.portalPath || '/' : '/')
          }
          className="flex items-center gap-3 text-left focus:outline-none"
        >
          <EventraLogo size={36} />
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gradient-to-r from-violet-50 to-fuchsia-50 dark:from-violet-950/60 dark:to-fuchsia-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800 font-mono">
            <Sparkles className="w-3 h-3 text-fuchsia-500" />
            RBAC
          </span>
        </button>

        {/* Center: Locked Portal Indicator (Authenticated) OR Portal Login Links (Logged Out) */}
        {currentUser && activeBadge ? (
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-2 px-4 py-1.5 rounded-2xl text-xs sm:text-sm font-semibold ${activeBadge.pillClass}`}
              title={`Authenticated session locked to ${activeBadge.label}`}
            >
              <ActiveIcon className="w-4 h-4 text-white" />
              <span>{activeBadge.label}</span>
              <Lock className="w-3 h-3 text-white/80 ml-0.5" />
            </div>
          </div>
        ) : (
          <nav className="hidden md:flex items-center bg-slate-100/90 dark:bg-slate-800/80 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-700 shadow-inner">
            {[
              { role: ROLES.STUDENT, label: 'Student Login', icon: GraduationCap, active: 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm' },
              { role: ROLES.ORGANIZER, label: 'Organizer Login', icon: Briefcase, active: 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm' },
              { role: ROLES.ADMIN, label: 'Admin Login', icon: ShieldCheck, active: 'bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-sm' }
            ].map((item) => {
              const Icon = item.icon;
              const config = PORTAL_CONFIG[item.role];
              const isCurrent =
                currentPath.startsWith(config.loginPath) ||
                (config.registerPath && currentPath.startsWith(config.registerPath));
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => onNavigate(config.loginPath)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                    isCurrent
                      ? item.active
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isCurrent ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Dark / Light Mode Toggle */}
          <button
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            className="flex items-center justify-center w-9 h-9 rounded-xl text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80 transition shadow-xs"
            aria-label="Toggle dark mode"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 animate-spin-once" />
            ) : (
              <Moon className="w-4 h-4 text-violet-600" />
            )}
          </button>

          {currentUser ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xs">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-violet-600 via-fuchsia-600 to-pink-500 p-[1.5px] shadow-xs">
                  <div className="w-full h-full bg-white dark:bg-slate-900 rounded-[10px] flex items-center justify-center font-display font-extrabold text-[11px] text-violet-700 dark:text-violet-400">
                    {getDisplayAvatar(currentUser)}
                  </div>
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight truncate max-w-[120px]">
                    {getDisplayName(currentUser)}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
                    {currentUser.role === ROLES.ADMIN ? 'Portal Administrator' : currentUser.role}
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Sign out of current portal"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition shadow-xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => onNavigate('/')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition shadow-xs"
            >
              Portal Hub
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
