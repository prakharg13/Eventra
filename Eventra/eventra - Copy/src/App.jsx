import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import StudentView from './components/StudentView';
import OrganizerView from './components/OrganizerView';
import AdminView from './components/AdminView';
import PortalHub from './components/PortalHub';
import PortalAuthPage from './components/PortalAuthPage';
import UnauthorizedView from './components/UnauthorizedView';
import EventModal from './components/EventModal';
import ToastContainer from './components/ToastContainer';
import { resolveRoute, PORTAL_CONFIG, normalizePathname, getDisplayName } from './utils/auth';

function MainLayout() {
  const { currentUser, addToast } = useApp();
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [pathname, setPathname] = useState(() => normalizePathname(window.location.pathname));
  const [authNotice, setAuthNotice] = useState('');
  const lastUnauthorizedToastRef = useRef('');

  const navigate = useCallback((toPath, options = {}) => {
    const normalized = normalizePathname(toPath);
    if (options.notice !== undefined) {
      setAuthNotice(options.notice);
    } else if (options.clearNotice !== false) {
      setAuthNotice('');
    }

    if (normalizePathname(window.location.pathname) !== normalized) {
      if (options.replace) {
        window.history.replaceState({}, '', normalized);
      } else {
        window.history.pushState({}, '', normalized);
      }
      setPathname(normalized);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePathname(window.location.pathname));
      setAuthNotice('');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const route = resolveRoute(pathname);

  // Clear modal if user logs out or switches route
  useEffect(() => {
    setSelectedEvent(null);
  }, [pathname, currentUser?.id]);

  // Unauthenticated visitor hitting a protected portal URL -> redirect immediately to that portal's login
  useEffect(() => {
    if (route.type === 'portal' && !currentUser) {
      const targetConfig = PORTAL_CONFIG[route.role];
      const msg = `Authentication required: Sign in with a ${route.role} account to access ${targetConfig.label}.`;
      addToast(msg, 'warning');
      navigate(targetConfig.loginPath, { replace: true, notice: msg });
    }
  }, [route.type, route.role, currentUser, navigate, addToast]);

  // Authenticated user hitting another portal's URL -> fire Unauthorized toast once
  useEffect(() => {
    if (route.type === 'portal' && currentUser && currentUser.role !== route.role) {
      const key = `${currentUser.id}:${route.path}`;
      if (lastUnauthorizedToastRef.current !== key) {
        lastUnauthorizedToastRef.current = key;
        addToast(
          `Unauthorized Access: ${currentUser.role} accounts cannot access the ${route.role} Portal.`,
          'error'
        );
      }
    } else {
      lastUnauthorizedToastRef.current = '';
    }
  }, [route.type, route.role, route.path, currentUser, addToast]);

  const renderRouteContent = () => {
    if (route.type === 'hub') {
      return <PortalHub onNavigate={navigate} />;
    }

    if (route.type === 'auth') {
      return (
        <PortalAuthPage
          portalRole={route.role}
          initialMode={route.mode}
          authNotice={authNotice}
          onNavigate={navigate}
        />
      );
    }

    if (route.type === 'blocked-admin-register') {
      return (
        <UnauthorizedView
          currentUser={currentUser}
          targetRole="Admin"
          reason="Public registration for Admin accounts is strictly disabled. Only authorized Administrators may sign in."
          redirectTo={PORTAL_CONFIG.Admin.loginPath}
          redirectLabel="Admin Login"
          onNavigate={navigate}
        />
      );
    }

    if (route.type === 'portal') {
      if (!currentUser) {
        return null; // Redirecting via useEffect above
      }

      if (currentUser.role !== route.role) {
        const targetConfig = PORTAL_CONFIG[route.role];
        return (
          <UnauthorizedView
            currentUser={currentUser}
            targetRole={route.role}
            reason={`Unauthorized Access: Your account (${getDisplayName(currentUser)}, role: ${currentUser.role}) is not authorized to open the ${targetConfig.label}.`}
            redirectTo={targetConfig.loginPath}
            redirectLabel={`${route.role} Login`}
            onNavigate={navigate}
          />
        );
      }

      if (route.role === 'Student') {
        return <StudentView onSelectEvent={(evt) => setSelectedEvent(evt)} />;
      }
      if (route.role === 'Organizer') {
        return <OrganizerView onSelectEvent={(evt) => setSelectedEvent(evt)} />;
      }
      if (route.role === 'Admin') {
        return <AdminView onSelectEvent={(evt) => setSelectedEvent(evt)} />;
      }
    }

    // Fallback for unknown routes
    return (
      <UnauthorizedView
        currentUser={currentUser}
        targetRole="Requested"
        reason={`The page "${pathname}" does not exist or requires portal authentication.`}
        redirectTo={currentUser ? PORTAL_CONFIG[currentUser.role].portalPath : '/'}
        redirectLabel={currentUser ? `${currentUser.role} Portal` : 'Portal Hub'}
        onNavigate={navigate}
      />
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col transition-colors duration-200">
      <Navbar currentPath={pathname} onNavigate={navigate} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {renderRouteContent()}
      </main>

      {selectedEvent && currentUser && (
        <EventModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}

      <ToastContainer />

      <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md py-6 mt-14 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 animate-pulse"></span>
            <span className="font-display">Eventra v2.0 • Role-Based Campus Portal System</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400 dark:text-slate-500 font-mono text-[11px]">
            <span>Isolated Student • Organizer • Admin Auth</span>
            <span>•</span>
            <span>React + Tailwind</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
