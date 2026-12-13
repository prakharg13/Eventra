import React from 'react';
import { useApp } from '../context/AppContext';
import { ROLES, PORTAL_CONFIG, getDisplayName } from '../utils/auth';
import {
  GraduationCap,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  Lock,
  UserPlus,
  LogIn,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export default function PortalHub({ onNavigate }) {
  const { currentUser, logout } = useApp();

  const cards = [
    {
      role: ROLES.STUDENT,
      title: 'Student Portal',
      subtitle: 'Discover campus events, purchase digital passes, and submit feedback.',
      icon: GraduationCap,
      gradient: 'from-violet-600 to-indigo-600',
      badgeBg: 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
      borderHover: 'hover:border-violet-300 dark:hover:border-violet-700',
      features: ['Separate Student Login & Registration', 'Browse & register for approved events', 'QR digital event passes & reviews'],
      allowRegister: true
    },
    {
      role: ROLES.ORGANIZER,
      title: 'Organizer Portal',
      subtitle: 'Host campus events, manage capacity, and mark live attendee check-ins.',
      icon: Briefcase,
      gradient: 'from-blue-600 to-cyan-600',
      badgeBg: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
      borderHover: 'hover:border-cyan-300 dark:hover:border-cyan-700',
      features: ['Separate Organizer Login & Registration', 'Create & edit club event proposals', 'Live participant attendance tracking'],
      allowRegister: true
    },
    {
      role: ROLES.ADMIN,
      title: 'Admin Portal',
      subtitle: 'Approve or reject event proposals, manage categories, and govern user access.',
      icon: ShieldCheck,
      gradient: 'from-fuchsia-600 to-pink-600',
      badgeBg: 'bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-800',
      borderHover: 'hover:border-fuchsia-300 dark:hover:border-fuchsia-700',
      features: ['Authorized Admin Sign-In Only', 'Self-registration strictly disabled', 'Campus-wide approvals & user RBAC'],
      allowRegister: false
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in py-4">
      {/* Hero Banner */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-7 sm:p-10 shadow-xs transition-colors">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-gradient-to-br from-violet-400/20 to-fuchsia-400/20 dark:from-violet-600/10 dark:to-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 dark:bg-violet-950/60 border border-violet-200/80 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-bold mb-4">
            <Lock className="w-3.5 h-3.5" /> Role-Based Portal Access Control (RBAC)
          </div>

          <h1 className="font-display font-black text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight leading-tight">
            Select Your Eventra Portal
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
            Each portal operates behind its own dedicated authentication boundary. Sign in with an account matching the portal role you want to access.
          </p>

          {currentUser && (
            <div className="mt-5 inline-flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <span className="text-slate-700 dark:text-slate-200">
                Signed in as <strong>{getDisplayName(currentUser)}</strong> ({currentUser.role})
              </span>
              <button
                onClick={() => onNavigate(PORTAL_CONFIG[currentUser.role].portalPath)}
                className="font-bold text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1"
              >
                Open {currentUser.role} Portal <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <button
                onClick={() => logout()}
                className="font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3 Separate Portal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          const config = PORTAL_CONFIG[card.role];
          const isCurrentRole = currentUser?.role === card.role;

          return (
            <div
              key={card.role}
              className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 ${card.borderHover} p-6 shadow-xs flex flex-col justify-between transition-all duration-200`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${card.gradient} text-white flex items-center justify-center shadow-md`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${card.badgeBg}`}>
                    {card.role} Role
                  </span>
                </div>

                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  {card.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {card.subtitle}
                </p>

                <ul className="mt-5 space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                  {card.features.map((feat) => (
                    <li key={feat} className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                {isCurrentRole ? (
                  <button
                    onClick={() => onNavigate(config.portalPath)}
                    className={`w-full py-2.5 px-4 rounded-xl bg-gradient-to-r ${card.gradient} text-white text-xs font-bold flex items-center justify-center gap-2 hover:opacity-95 transition shadow-sm`}
                  >
                    <span>Enter {card.title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => onNavigate(config.loginPath)}
                      className={`w-full py-2.5 px-4 rounded-xl bg-gradient-to-r ${card.gradient} text-white text-xs font-bold flex items-center justify-center gap-2 hover:opacity-95 transition shadow-sm`}
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{card.role} Sign In</span>
                    </button>

                    {card.allowRegister ? (
                      <button
                        onClick={() => onNavigate(config.registerPath)}
                        className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Register as {card.role}</span>
                      </button>
                    ) : (
                      <div className="w-full py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 font-medium">
                        <Lock className="w-3.5 h-3.5 text-fuchsia-500" />
                        <span>Public Registration Disabled</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
