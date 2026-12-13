import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { DEMO_CREDENTIALS } from '../data/seedData';
import { ROLES, PORTAL_CONFIG, getDisplayName } from '../utils/auth';
import {
  GraduationCap,
  Briefcase,
  ShieldCheck,
  Lock,
  Mail,
  KeyRound,
  User,
  Building2,
  Hash,
  Users,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  LogIn,
  UserPlus
} from 'lucide-react';

const PORTAL_META = {
  [ROLES.STUDENT]: {
    title: 'Student Portal Authentication',
    subtitle: 'Sign in with your Student credentials or create a new Student account.',
    icon: GraduationCap,
    gradient: 'from-violet-600 to-indigo-600',
    badgeClass: 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    ringClass: 'focus:ring-violet-500',
    allowRegistration: true
  },
  [ROLES.ORGANIZER]: {
    title: 'Organizer Portal Authentication',
    subtitle: 'Sign in with your Organizer credentials or register a club organizer account.',
    icon: Briefcase,
    gradient: 'from-blue-600 to-cyan-600',
    badgeClass: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
    ringClass: 'focus:ring-cyan-500',
    allowRegistration: true
  },
  [ROLES.ADMIN]: {
    title: 'Admin Portal Authentication',
    subtitle: 'Restricted access for authorized Campus Administrators only.',
    icon: ShieldCheck,
    gradient: 'from-fuchsia-600 to-pink-600',
    badgeClass: 'bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-800',
    ringClass: 'focus:ring-fuchsia-500',
    allowRegistration: false
  }
};

export default function PortalAuthPage({ portalRole, initialMode = 'login', authNotice = '', onNavigate }) {
  const {
    currentUser,
    loginForPortal,
    registerStudent,
    registerOrganizer,
    logout
  } = useApp();

  const meta = PORTAL_META[portalRole];
  const config = PORTAL_CONFIG[portalRole];
  const Icon = meta.icon;

  // Admin portal can NEVER enter register mode
  const [mode, setMode] = useState(
    meta.allowRegistration && initialMode === 'register' ? 'register' : 'login'
  );

  useEffect(() => {
    setMode(meta.allowRegistration && initialMode === 'register' ? 'register' : 'login');
    setError('');
  }, [portalRole, initialMode, meta.allowRegistration]);

  // If already logged in with THIS portal's role, go directly to the portal
  useEffect(() => {
    if (currentUser && currentUser.role === portalRole) {
      onNavigate(config.portalPath, { replace: true });
    }
  }, [currentUser, portalRole, config.portalPath, onNavigate]);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration state (Student & Organizer only)
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    rollNo: '',
    club: '',
    department: '',
    password: '',
    confirmPassword: ''
  });

  const [error, setError] = useState('');

  const handleTabChange = (nextMode) => {
    if (!meta.allowRegistration && nextMode === 'register') return;
    setError('');
    setMode(nextMode);
    const targetPath = nextMode === 'register' ? config.registerPath : config.loginPath;
    if (targetPath) {
      onNavigate(targetPath, { replace: true });
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setError('');
    const result = loginForPortal(portalRole, loginEmail, loginPassword);
    if (!result.success) {
      setError(result.error);
      return;
    }
    onNavigate(config.portalPath, { replace: true });
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!meta.allowRegistration || portalRole === ROLES.ADMIN) {
      setError('Admin self-registration is strictly disabled.');
      return;
    }

    if (!regForm.password.trim() || regForm.password.trim().length < 6) {
      setError('Password must be at least 6 non-whitespace characters.');
      return;
    }

    if (regForm.password !== regForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    let result;
    if (portalRole === ROLES.STUDENT) {
      result = registerStudent({
        name: regForm.name,
        email: regForm.email,
        password: regForm.password,
        rollNo: regForm.rollNo,
        department: regForm.department
      });
    } else if (portalRole === ROLES.ORGANIZER) {
      result = registerOrganizer({
        name: regForm.name,
        email: regForm.email,
        password: regForm.password,
        club: regForm.club,
        department: regForm.department
      });
    }

    if (!result?.success) {
      setError(result?.error || 'Registration failed.');
      return;
    }

    onNavigate(config.portalPath, { replace: true });
  };

  const portalDemos = DEMO_CREDENTIALS[portalRole] || [];

  return (
    <div className="max-w-lg mx-auto py-4 sm:py-8 animate-fade-in">
      <button
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-4 transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>All Portals</span>
      </button>

      {/* Active other-role session banner */}
      {currentUser && currentUser.role !== portalRole && (
        <div className="mb-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold">
              Signed in as {getDisplayName(currentUser)} ({currentUser.role})
            </p>
            <p className="text-amber-700 dark:text-amber-300 mt-0.5">
              Your {currentUser.role} session cannot open the {portalRole} Portal. Sign in with a {portalRole} account below.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => onNavigate(PORTAL_CONFIG[currentUser.role].portalPath)}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-100/60 transition"
            >
              My Portal
            </button>
            <button
              onClick={() => logout()}
              className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700 transition"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Redirect / Auth notice banner */}
      {authNotice && (
        <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
          <span>{authNotice}</span>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Card Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/40">
          <div className="flex items-center justify-between mb-3">
            <div className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${meta.gradient} text-white flex items-center justify-center shadow-md`}>
              <Icon className="w-5 h-5" />
            </div>
            <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${meta.badgeClass}`}>
              {portalRole} Role Required
            </span>
          </div>

          <h1 className="font-display font-black text-2xl text-slate-900 dark:text-white tracking-tight">
            {meta.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {meta.subtitle}
          </p>

          {/* Login / Register Toggle (Disabled for Admin) */}
          {meta.allowRegistration ? (
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl mt-5 border border-slate-200/70 dark:border-slate-700">
              <button
                type="button"
                onClick={() => handleTabChange('login')}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  mode === 'login'
                    ? `bg-gradient-to-r ${meta.gradient} text-white shadow-xs`
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{portalRole} Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('register')}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  mode === 'register'
                    ? `bg-gradient-to-r ${meta.gradient} text-white shadow-xs`
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 p-3 rounded-2xl bg-fuchsia-50/70 dark:bg-fuchsia-950/30 border border-fuchsia-200 dark:border-fuchsia-800/80 flex items-center gap-2.5 text-xs text-fuchsia-800 dark:text-fuchsia-300">
              <Lock className="w-4 h-4 flex-shrink-0 text-fuchsia-600 dark:text-fuchsia-400" />
              <span>
                <strong>Admin Registration Disabled:</strong> Only pre-authorized Administrator accounts can sign in here.
              </span>
            </div>
          )}
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {portalRole} Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={`Enter your ${portalRole.toLowerCase()} email`}
                    className={`w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`w-full pl-10 pr-10 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className={`w-full py-3 rounded-xl bg-gradient-to-r ${meta.gradient} text-white text-xs font-bold hover:opacity-95 active:scale-[0.99] transition shadow-md flex items-center justify-center gap-2`}
              >
                <span>Sign In to {portalRole} Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    placeholder={portalRole === ROLES.STUDENT ? 'e.g., Ananya Gupta' : 'e.g., Vikram Singh'}
                    className={`w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Campus Email *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    placeholder="name@campus.edu"
                    className={`w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {portalRole === ROLES.STUDENT ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Roll Number *</label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={regForm.rollNo}
                        onChange={(e) => setRegForm({ ...regForm, rollNo: e.target.value })}
                        placeholder="e.g., 24CS1021"
                        className={`w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass} font-mono`}
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Club / Society *</label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={regForm.club}
                        onChange={(e) => setRegForm({ ...regForm, club: e.target.value })}
                        placeholder="e.g., AI & Robotics Club"
                        className={`w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass}`}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Department *</label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={regForm.department}
                      onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
                      placeholder="e.g., Computer Science"
                      className={`w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass}`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Password * (min 6 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    placeholder="Create password"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Confirm Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regForm.confirmPassword}
                    onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                    placeholder="Repeat password"
                    className={`w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${meta.ringClass}`}
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                <span>
                  Registration strictly creates an account with the <strong>{portalRole}</strong> role only.
                </span>
              </div>

              <button
                type="submit"
                className={`w-full py-3 rounded-xl bg-gradient-to-r ${meta.gradient} text-white text-xs font-bold hover:opacity-95 active:scale-[0.99] transition shadow-md flex items-center justify-center gap-2`}
              >
                <span>Register {portalRole} Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Seeded Credentials for THIS portal (Click to Autofill) */}
          {mode === 'login' && portalDemos.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono mb-2">
                Seeded {portalRole} Accounts (Click to Autofill)
              </p>
              <div className="space-y-1.5">
                {portalDemos.map((cred) => (
                  <button
                    key={cred.email}
                    type="button"
                    onClick={() => {
                      setLoginEmail(cred.email);
                      setLoginPassword(cred.password);
                      setError('');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-between text-[11px]"
                  >
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{cred.label}</span>
                      <span className="block font-mono text-slate-500 dark:text-slate-400">{cred.email}</span>
                    </div>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                      {cred.password}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
