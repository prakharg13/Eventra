import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  INITIAL_USERS,
  INITIAL_CATEGORIES,
  INITIAL_EVENTS,
  INITIAL_REGISTRATIONS,
  INITIAL_ATTENDANCE,
  INITIAL_FEEDBACK
} from '../data/seedData';
import {
  ROLES,
  ADMIN_DISPLAY_NAME,
  ADMIN_DISPLAY_AVATAR,
  getDisplayName,
  hashPassword,
  verifyPassword,
  generateSessionToken
} from '../utils/auth';
import {
  sanitizeText,
  isValidEmail,
  validatePassword,
  isValidPhone,
  sanitizeImageUrl
} from '../utils/validation';

const AppContext = createContext();

export const EVENT_LIFECYCLE_STATUSES = ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'];

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 30 * 1000; // 30 seconds

const STORAGE_KEYS = {
  USERS: 'eventra_users_v1',
  CATEGORIES: 'eventra_categories_v1',
  EVENTS: 'eventra_events_v1',
  REGISTRATIONS: 'eventra_registrations_v1',
  ATTENDANCE: 'eventra_attendance_v1',
  FEEDBACK: 'eventra_feedback_v1',
  SESSION: 'eventra_auth_session_v2',
  LEGACY_CURRENT_USER_ID: 'eventra_current_user_id_v1'
};

function loadStorage(key, fallback) {
  try {
    const item = localStorage.getItem(key);
    return item !== null ? JSON.parse(item) : fallback;
  } catch (err) {
    console.warn(`Error reading localStorage for key: ${key}`, err);
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Error writing localStorage for key: ${key}`, err);
  }
}

function isValidSessionObject(saved) {
  if (!saved || typeof saved !== 'object') return false;
  if (!saved.userId || !saved.role || typeof saved.token !== 'string' || saved.token.length < 12) {
    return false;
  }
  const issuedAt = Date.parse(saved.loginAt || '');
  if (Number.isNaN(issuedAt) || Date.now() - issuedAt > SESSION_TTL_MS) {
    return false;
  }
  return Object.values(ROLES).includes(saved.role);
}

function hydrateUsersWithHashes(storedUsers) {
  if (!Array.isArray(storedUsers)) {
    return INITIAL_USERS;
  }

  const seededMap = new Map(INITIAL_USERS.map((u) => [u.id, u]));
  const hydrated = storedUsers.map((u) => {
    const seeded = seededMap.get(u.id);
    const withHash = u.passwordHash || !seeded ? u : { ...u, passwordHash: seeded.passwordHash };
    if (withHash.role === ROLES.ADMIN) {
      return { ...withHash, name: ADMIN_DISPLAY_NAME, avatar: ADMIN_DISPLAY_AVATAR };
    }
    return withHash;
  });

  // Ensure an active Admin account always exists so Admin login is never locked out
  const hasActiveAdmin = hydrated.some((u) => u.role === ROLES.ADMIN && u.status === 'Active');
  if (!hasActiveAdmin) {
    const defaultAdmin = INITIAL_USERS.find((u) => u.role === ROLES.ADMIN);
    if (defaultAdmin) {
      const existingIdx = hydrated.findIndex((u) => u.id === defaultAdmin.id || u.email.toLowerCase() === defaultAdmin.email.toLowerCase());
      if (existingIdx > -1) {
        hydrated[existingIdx] = { ...defaultAdmin, ...hydrated[existingIdx], role: ROLES.ADMIN, status: 'Active', name: ADMIN_DISPLAY_NAME, avatar: ADMIN_DISPLAY_AVATAR, passwordHash: hydrated[existingIdx].passwordHash || defaultAdmin.passwordHash };
      } else {
        hydrated.push(defaultAdmin);
      }
    }
  }

  return hydrated;
}

function hydrateEvents(storedEvents) {
  const source = Array.isArray(storedEvents) ? storedEvents : INITIAL_EVENTS;
  return source.map((e) => ({
    ...e,
    lifecycleStatus: EVENT_LIFECYCLE_STATUSES.includes(e.lifecycleStatus) ? e.lifecycleStatus : 'Upcoming',
    image: sanitizeImageUrl(e.image || '')
  }));
}

function makeAvatar(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function stripSensitiveUserFields(user) {
  if (!user) return null;
  const { passwordHash: _omitted, ...safeUser } = user;
  return safeUser;
}

export function AppProvider({ children }) {
  // Internal user records (including passwordHash) kept private inside AppProvider
  const [userRecords, setUserRecords] = useState(() =>
    hydrateUsersWithHashes(loadStorage(STORAGE_KEYS.USERS, INITIAL_USERS))
  );
  const [categories, setCategories] = useState(() => loadStorage(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES));
  const [events, setEvents] = useState(() =>
    hydrateEvents(loadStorage(STORAGE_KEYS.EVENTS, INITIAL_EVENTS))
  );
  const [registrations, setRegistrations] = useState(() => loadStorage(STORAGE_KEYS.REGISTRATIONS, INITIAL_REGISTRATIONS));
  const [attendance, setAttendance] = useState(() => loadStorage(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE));
  const [feedback, setFeedback] = useState(() => loadStorage(STORAGE_KEYS.FEEDBACK, INITIAL_FEEDBACK));

  // Authenticated session: { userId, role, token, loginAt } | null
  const [session, setSession] = useState(() => {
    localStorage.removeItem(STORAGE_KEYS.LEGACY_CURRENT_USER_ID);
    const saved = loadStorage(STORAGE_KEYS.SESSION, null);
    if (!isValidSessionObject(saved)) {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      return null;
    }
    return saved;
  });

  // In-memory login attempt tracking per portal+email
  const loginAttemptsRef = useRef(new Map());

  // Dark / Light Mode theme state
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('eventra_theme') || 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('eventra_theme', theme);
  }, [theme]);

  // Toasts with timer cleanup
  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    const timer = setTimeout(() => {
      removeToast(id);
    }, 4200);
    toastTimersRef.current.set(id, timer);
  }, [removeToast]);

  useEffect(() => {
    return () => {
      toastTimersRef.current.forEach((timer) => clearTimeout(timer));
      toastTimersRef.current.clear();
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      addToast(`Switched to ${next} mode`, 'info');
      return next;
    });
  }, [addToast]);

  // Persist database collections to localStorage
  useEffect(() => { saveStorage(STORAGE_KEYS.USERS, userRecords); }, [userRecords]);
  useEffect(() => { saveStorage(STORAGE_KEYS.CATEGORIES, categories); }, [categories]);
  useEffect(() => { saveStorage(STORAGE_KEYS.EVENTS, events); }, [events]);
  useEffect(() => { saveStorage(STORAGE_KEYS.REGISTRATIONS, registrations); }, [registrations]);
  useEffect(() => { saveStorage(STORAGE_KEYS.ATTENDANCE, attendance); }, [attendance]);
  useEffect(() => { saveStorage(STORAGE_KEYS.FEEDBACK, feedback); }, [feedback]);
  useEffect(() => {
    if (session) {
      saveStorage(STORAGE_KEYS.SESSION, session);
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  }, [session]);

  // Real-time cross-tab synchronization
  useEffect(() => {
    const handleStorageSync = (e) => {
      if (!e.key || e.newValue === null) return;
      try {
        const parsed = JSON.parse(e.newValue);
        switch (e.key) {
          case STORAGE_KEYS.USERS:
            setUserRecords(hydrateUsersWithHashes(parsed));
            break;
          case STORAGE_KEYS.CATEGORIES:
            setCategories(parsed);
            break;
          case STORAGE_KEYS.EVENTS:
            setEvents(hydrateEvents(parsed));
            break;
          case STORAGE_KEYS.REGISTRATIONS:
            setRegistrations(parsed);
            break;
          case STORAGE_KEYS.ATTENDANCE:
            setAttendance(parsed);
            break;
          case STORAGE_KEYS.FEEDBACK:
            setFeedback(parsed);
            break;
          case STORAGE_KEYS.SESSION:
            setSession(isValidSessionObject(parsed) ? parsed : null);
            break;
          default:
            break;
        }
      } catch {
        // Ignore malformed external storage writes
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // Public sanitized users (never exposes passwordHash to UI components)
  const users = useMemo(
    () => userRecords.map(stripSensitiveUserFields),
    [userRecords]
  );

  // Strict authenticated user derivation
  const currentUser = useMemo(() => {
    if (!isValidSessionObject(session)) return null;
    const matched = userRecords.find((u) => u.id === session.userId);
    if (!matched) return null;
    if (matched.role !== session.role) return null;
    if (matched.status !== 'Active') return null;
    return stripSensitiveUserFields(matched);
  }, [session, userRecords]);

  // Clear invalid/expired/suspended session automatically
  useEffect(() => {
    if (session && !currentUser) {
      setSession(null);
    }
  }, [session, currentUser]);

  const activeRole = currentUser ? currentUser.role : null;

  // ---------------- PORTAL AUTHENTICATION & REGISTRATION (RBAC) ----------------

  const loginForPortal = useCallback((portalRole, email, password) => {
    if (!Object.values(ROLES).includes(portalRole)) {
      return { success: false, error: 'Invalid portal specified.' };
    }

    const normalizedEmail = sanitizeText(email, 254).toLowerCase();
    if (!normalizedEmail || !password) {
      return { success: false, error: 'Please enter both email and password.' };
    }
    if (!isValidEmail(normalizedEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    const attemptKey = `${portalRole}:${normalizedEmail}`;
    const tracker = loginAttemptsRef.current.get(attemptKey);
    const now = Date.now();
    if (tracker && tracker.lockedUntil > now) {
      const waitSec = Math.ceil((tracker.lockedUntil - now) / 1000);
      return {
        success: false,
        code: 'RATE_LIMITED',
        error: `Too many failed login attempts. Please wait ${waitSec}s before trying again.`
      };
    }

    const user = userRecords.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      const nextCount = (tracker && tracker.lockedUntil <= now ? tracker.count : 0) + 1;
      loginAttemptsRef.current.set(attemptKey, {
        count: nextCount >= MAX_LOGIN_ATTEMPTS ? 0 : nextCount,
        lockedUntil: nextCount >= MAX_LOGIN_ATTEMPTS ? now + LOGIN_LOCKOUT_MS : 0
      });
      if (nextCount >= MAX_LOGIN_ATTEMPTS) {
        return {
          success: false,
          code: 'RATE_LIMITED',
          error: 'Too many failed login attempts. Login temporarily locked for 30 seconds.'
        };
      }
      return { success: false, error: 'Invalid email or password.' };
    }

    if (user.status !== 'Active') {
      return {
        success: false,
        code: 'ACCOUNT_SUSPENDED',
        error: 'Your account is currently suspended. Please contact ADMIN.'
      };
    }

    if (user.role !== portalRole) {
      return {
        success: false,
        code: 'ROLE_MISMATCH',
        actualRole: user.role,
        error: `Unauthorized: This account has the "${user.role}" role and cannot log in to the ${portalRole} Portal. Please use the ${user.role} Login.`
      };
    }

    loginAttemptsRef.current.delete(attemptKey);

    const newSession = {
      userId: user.id,
      role: user.role,
      token: generateSessionToken(),
      loginAt: new Date().toISOString()
    };

    setSession(newSession);
    addToast(`Welcome back, ${getDisplayName(user)}! Signed in to ${portalRole} Portal.`, 'success');
    return { success: true, user: stripSensitiveUserFields(user) };
  }, [userRecords, addToast]);

  const registerStudent = useCallback(({ name, email, password, rollNo, department }) => {
    const cleanName = sanitizeText(name, 100);
    const normalizedEmail = sanitizeText(email, 254).toLowerCase();
    const cleanRollNo = sanitizeText(rollNo, 32).toUpperCase();
    const cleanDepartment = sanitizeText(department, 100);

    if (!cleanName || !normalizedEmail || !password || !cleanRollNo || !cleanDepartment) {
      return { success: false, error: 'All student registration fields are required.' };
    }
    if (!isValidEmail(normalizedEmail)) {
      return { success: false, error: 'Please enter a valid campus email address.' };
    }
    const pwdCheck = validatePassword(password);
    if (!pwdCheck.valid) {
      return { success: false, error: pwdCheck.error };
    }

    const exists = userRecords.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (exists) {
      return { success: false, error: 'An account with this email already exists.' };
    }

    const newStudent = {
      id: `usr_student_${Date.now()}`,
      name: cleanName,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      rollNo: cleanRollNo,
      department: cleanDepartment,
      role: ROLES.STUDENT,
      status: 'Active',
      avatar: makeAvatar(cleanName)
    };

    setUserRecords((prev) => [...prev, newStudent]);
    setSession({
      userId: newStudent.id,
      role: ROLES.STUDENT,
      token: generateSessionToken(),
      loginAt: new Date().toISOString()
    });
    addToast(`Student account created! Welcome to Eventra, ${newStudent.name}.`, 'success');
    return { success: true, user: stripSensitiveUserFields(newStudent) };
  }, [userRecords, addToast]);

  const registerOrganizer = useCallback(({ name, email, password, club, department }) => {
    const cleanName = sanitizeText(name, 100);
    const normalizedEmail = sanitizeText(email, 254).toLowerCase();
    const cleanClub = sanitizeText(club, 100);
    const cleanDepartment = sanitizeText(department, 100);

    if (!cleanName || !normalizedEmail || !password || !cleanClub || !cleanDepartment) {
      return { success: false, error: 'All organizer registration fields are required.' };
    }
    if (!isValidEmail(normalizedEmail)) {
      return { success: false, error: 'Please enter a valid campus email address.' };
    }
    const pwdCheck = validatePassword(password);
    if (!pwdCheck.valid) {
      return { success: false, error: pwdCheck.error };
    }

    const exists = userRecords.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (exists) {
      return { success: false, error: 'An account with this email already exists.' };
    }

    const newOrganizer = {
      id: `usr_org_${Date.now()}`,
      name: cleanName,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      club: cleanClub,
      department: cleanDepartment,
      role: ROLES.ORGANIZER,
      status: 'Active',
      avatar: makeAvatar(cleanName)
    };

    setUserRecords((prev) => [...prev, newOrganizer]);
    setSession({
      userId: newOrganizer.id,
      role: ROLES.ORGANIZER,
      token: generateSessionToken(),
      loginAt: new Date().toISOString()
    });
    addToast(`Organizer account created! Welcome to Eventra, ${newOrganizer.name}.`, 'success');
    return { success: true, user: stripSensitiveUserFields(newOrganizer) };
  }, [userRecords, addToast]);

  const logout = useCallback((silent = false) => {
    setSession(null);
    if (!silent) {
      addToast('Signed out securely.', 'info');
    }
  }, [addToast]);

  const requireRole = useCallback((expectedRole, actionName) => {
    if (!currentUser || currentUser.status !== 'Active') {
      addToast(`Authentication required to ${actionName}.`, 'error');
      return false;
    }
    if (currentUser.role !== expectedRole) {
      addToast(`Unauthorized: Only ${expectedRole} accounts can ${actionName}.`, 'error');
      return false;
    }
    return true;
  }, [currentUser, addToast]);

  // ---------------- STUDENT ACTIONS (RBAC PROTECTED) ----------------
  const registerForEvent = useCallback((eventId, studentDetails = {}, paymentDetails = {}) => {
    if (!requireRole(ROLES.STUDENT, 'register for events')) {
      return { success: false };
    }

    const event = events.find((e) => e.id === eventId);
    if (!event) {
      addToast('Event not found!', 'error');
      return { success: false };
    }

    if (event.status !== 'Approved') {
      addToast('Registration closed: Event is awaiting administrative approval.', 'warning');
      return { success: false };
    }

    const lifecycle = event.lifecycleStatus || 'Upcoming';
    if (lifecycle === 'Cancelled' || lifecycle === 'Completed') {
      addToast(`Registration closed: Event is marked as ${lifecycle}.`, 'warning');
      return { success: false };
    }

    const alreadyRegistered = registrations.some(
      (r) => r.eventId === eventId && r.userId === currentUser.id && r.status === 'Confirmed'
    );
    if (alreadyRegistered) {
      addToast('Already registered! You cannot register twice for this event.', 'error');
      return { success: false };
    }

    if (event.registeredCount >= event.capacity) {
      addToast('Registration full! All available seats have been booked.', 'error');
      return { success: false };
    }

    const cleanStudentName = sanitizeText(studentDetails.name || currentUser.name, 100);
    const cleanRollNo = sanitizeText(studentDetails.rollNo || currentUser.rollNo || '22CS1045', 32).toUpperCase();
    const cleanDepartment = sanitizeText(studentDetails.department || currentUser.department || 'Computer Science', 100);
    const cleanPhone = sanitizeText(studentDetails.phone || '+91 98765 43210', 24);

    if (!cleanStudentName || !cleanRollNo || !cleanDepartment || !isValidPhone(cleanPhone)) {
      addToast('Please provide valid student name, roll number, department, and phone number.', 'error');
      return { success: false };
    }

    // Authoritative fee derived strictly from the event record
    const authoritativeFee = Math.max(0, Number(event.fee ?? 150) || 0);
    const allowedMethods = ['UPI', 'CampusCard', 'Card', 'Free Event Pass'];
    const method = authoritativeFee === 0
      ? 'Free Event Pass'
      : (allowedMethods.includes(paymentDetails.method) ? paymentDetails.method : 'UPI');

    const catPrefix = (event.category || 'CAMPUS').substring(0, 4).toUpperCase();
    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    const ticketCode = `EVT-${catPrefix}-${randomDigits}`;

    const newReg = {
      id: `reg_${Date.now()}`,
      eventId,
      userId: currentUser.id,
      ticketCode,
      studentName: cleanStudentName,
      rollNo: cleanRollNo,
      department: cleanDepartment,
      year: sanitizeText(studentDetails.year || '3rd Year', 40),
      phone: cleanPhone,
      payment: {
        amount: authoritativeFee,
        status: 'Success',
        method,
        txnId: authoritativeFee === 0
          ? 'FREE-COMPLIMENTARY'
          : `TXN-${method.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`,
        paidAt: new Date().toISOString()
      },
      registeredAt: new Date().toISOString(),
      status: 'Confirmed'
    };

    setRegistrations((prev) => [newReg, ...prev]);
    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, registeredCount: e.registeredCount + 1 } : e))
    );

    addToast(`Payment verified & registered! Pass #${ticketCode} generated.`, 'success');
    return { success: true, ticketCode, registration: newReg };
  }, [requireRole, events, registrations, currentUser, addToast]);

  const cancelRegistration = useCallback((registrationId) => {
    if (!requireRole(ROLES.STUDENT, 'cancel a registration')) return;

    const reg = registrations.find((r) => r.id === registrationId);
    if (!reg) return;
    if (reg.userId !== currentUser.id) {
      addToast('Unauthorized: You can only cancel your own registration.', 'error');
      return;
    }

    setRegistrations((prev) => {
      if (!prev.some((r) => r.id === registrationId)) return prev;
      return prev.filter((r) => r.id !== registrationId);
    });
    setEvents((prev) =>
      prev.map((e) =>
        e.id === reg.eventId ? { ...e, registeredCount: Math.max(0, e.registeredCount - 1) } : e
      )
    );
    addToast('Registration cancelled. Seat has been released.', 'info');
  }, [requireRole, registrations, currentUser, addToast]);

  const submitFeedback = useCallback((eventId, rating, comment) => {
    if (!requireRole(ROLES.STUDENT, 'submit event feedback')) return;

    const cleanComment = sanitizeText(comment, 1000);
    const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
    if (!cleanComment) {
      addToast('Please enter a feedback comment before submitting.', 'warning');
      return;
    }

    const newFeedback = {
      id: `fb_${Date.now()}`,
      eventId,
      userId: currentUser.id,
      userName: currentUser.name,
      rating: numericRating,
      comment: cleanComment,
      createdAt: new Date().toISOString()
    };

    setFeedback((prev) => [newFeedback, ...prev]);
    addToast('Feedback submitted! Thank you for rating this event.', 'success');
  }, [requireRole, currentUser, addToast]);

  // ---------------- ORGANIZER ACTIONS (RBAC + OWNERSHIP PROTECTED) ----------------
  const createEvent = useCallback((eventData) => {
    if (!requireRole(ROLES.ORGANIZER, 'create events')) return { success: false };

    const cleanTitle = sanitizeText(eventData.title, 150);
    const cleanVenue = sanitizeText(eventData.venue, 150);
    const cleanImage = sanitizeImageUrl(eventData.image || '');
    const capacity = Math.max(5, Math.min(5000, Number(eventData.capacity) || 50));

    if (!cleanTitle || !cleanVenue) {
      addToast('Event title and venue are required.', 'error');
      return { success: false };
    }
    if (eventData.image && eventData.image.trim() && !cleanImage) {
      addToast('Cover image URL must be a valid http:// or https:// URL.', 'error');
      return { success: false };
    }

    const newEvent = {
      ...eventData,
      id: `evt_${Date.now()}`,
      title: cleanTitle,
      venue: cleanVenue,
      description: sanitizeText(eventData.description, 2000),
      capacity,
      registeredCount: 0,
      organizerId: currentUser.id,
      organizerName: currentUser.name + (currentUser.club ? ` (${currentUser.club})` : ''),
      status: 'Pending',
      lifecycleStatus: 'Upcoming',
      image: cleanImage,
      fee: Math.max(0, Number(eventData.fee) || 0),
      createdAt: new Date().toISOString()
    };

    setEvents((prev) => [newEvent, ...prev]);
    addToast(`"${newEvent.title}" created & submitted for Admin approval!`, 'success');
    return { success: true, event: newEvent };
  }, [requireRole, currentUser, addToast]);

  const updateEvent = useCallback((eventId, updatedData) => {
    if (!requireRole(ROLES.ORGANIZER, 'update events')) return { success: false };

    const target = events.find((e) => e.id === eventId);
    if (!target) return { success: false };
    if (target.organizerId !== currentUser.id) {
      addToast('Unauthorized: Organizers can only edit their own events.', 'error');
      return { success: false };
    }

    const cleanTitle = sanitizeText(updatedData.title ?? target.title, 150);
    const cleanVenue = sanitizeText(updatedData.venue ?? target.venue, 150);
    const nextCapacity = Math.max(1, Math.min(5000, Number(updatedData.capacity ?? target.capacity) || 50));
    if (!cleanTitle || !cleanVenue) {
      addToast('Event title and venue cannot be empty.', 'error');
      return { success: false };
    }
    if (nextCapacity < target.registeredCount) {
      addToast(`Capacity cannot be less than currently booked seats (${target.registeredCount}).`, 'error');
      return { success: false };
    }

    const cleanImage = updatedData.image !== undefined ? sanitizeImageUrl(updatedData.image) : (target.image || '');
    if (updatedData.image && updatedData.image.trim() && !cleanImage) {
      addToast('Cover image URL must be a valid http:// or https:// URL.', 'error');
      return { success: false };
    }

    const { status: _ignoredStatus, organizerId: _ignoredOrgId, lifecycleStatus: _ignoredLifecycle, ...safeUpdates } = updatedData;

    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId
          ? {
              ...evt,
              ...safeUpdates,
              title: cleanTitle,
              venue: cleanVenue,
              description: sanitizeText(updatedData.description ?? evt.description, 2000),
              capacity: nextCapacity,
              fee: Math.max(0, Number(updatedData.fee ?? evt.fee) || 0),
              image: cleanImage
            }
          : evt
      )
    );
    addToast('Event details updated successfully.', 'success');
    return { success: true };
  }, [requireRole, events, currentUser, addToast]);

  const deleteEvent = useCallback((eventId) => {
    if (!requireRole(ROLES.ORGANIZER, 'delete events')) return;

    const target = events.find((e) => e.id === eventId);
    if (!target) return;
    if (target.organizerId !== currentUser.id) {
      addToast('Unauthorized: Organizers can only delete their own events.', 'error');
      return;
    }

    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    setRegistrations((prev) => prev.filter((r) => r.eventId !== eventId));
    setAttendance((prev) => prev.filter((a) => a.eventId !== eventId));
    setFeedback((prev) => prev.filter((f) => f.eventId !== eventId));
    addToast(`Event "${target.title}" was deleted.`, 'info');
  }, [requireRole, events, currentUser, addToast]);

  const toggleAttendance = useCallback((eventId, userId, status) => {
    if (!currentUser || currentUser.status !== 'Active') {
      addToast('Authentication required to mark attendance.', 'error');
      return;
    }
    if (currentUser.role !== ROLES.ORGANIZER && currentUser.role !== ROLES.ADMIN) {
      addToast('Unauthorized: Only Organizers or Admins can mark event attendance.', 'error');
      return;
    }

    const targetEvent = events.find((e) => e.id === eventId);
    if (currentUser.role === ROLES.ORGANIZER && targetEvent && targetEvent.organizerId !== currentUser.id) {
      addToast('Unauthorized: Organizers can only mark attendance for their own events.', 'error');
      return;
    }

    setAttendance((prev) => {
      const existingIndex = prev.findIndex((a) => a.eventId === eventId && a.userId === userId);
      if (existingIndex > -1) {
        const copy = [...prev];
        copy[existingIndex] = {
          ...copy[existingIndex],
          status,
          markedAt: new Date().toISOString()
        };
        return copy;
      }
      return [
        ...prev,
        {
          id: `att_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          eventId,
          userId,
          status,
          markedAt: new Date().toISOString()
        }
      ];
    });
    addToast(`Attendance marked as ${status}`, 'success');
  }, [currentUser, events, addToast]);

  // ---------------- ADMIN ACTIONS (FULL RBAC CONTROL) ----------------
  const approveEvent = useCallback((eventId) => {
    if (!requireRole(ROLES.ADMIN, 'approve events')) return;

    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, status: 'Approved' } : e))
    );
    addToast('Event approved! It is now live for all students to browse and register.', 'success');
  }, [requireRole, addToast]);

  const rejectEvent = useCallback((eventId) => {
    if (!requireRole(ROLES.ADMIN, 'reject events')) return;

    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, status: 'Rejected' } : e))
    );
    addToast('Event request has been marked as Rejected.', 'warning');
  }, [requireRole, addToast]);

  const adminCreateEvent = useCallback((eventData) => {
    if (!requireRole(ROLES.ADMIN, 'create events')) return { success: false, error: 'Unauthorized.' };

    const cleanTitle = sanitizeText(eventData.title, 150);
    const cleanVenue = sanitizeText(eventData.venue, 150);
    if (!cleanTitle || !cleanVenue) {
      const error = 'Event title and venue are required.';
      addToast(error, 'error');
      return { success: false, error };
    }

    const cleanImage = sanitizeImageUrl(eventData.image || '');
    if (eventData.image && eventData.image.trim() && !cleanImage) {
      const error = 'Cover image URL must be a valid http:// or https:// URL.';
      addToast(error, 'error');
      return { success: false, error };
    }

    const assignedOrg = eventData.organizerId
      ? userRecords.find((u) => u.id === eventData.organizerId)
      : null;

    const organizerName = assignedOrg
      ? assignedOrg.role === ROLES.ADMIN
        ? ADMIN_DISPLAY_NAME
        : assignedOrg.name + (assignedOrg.club ? ` (${assignedOrg.club})` : '')
      : sanitizeText(eventData.organizerName || ADMIN_DISPLAY_NAME, 120);

    const newEvent = {
      id: `evt_${Date.now()}`,
      title: cleanTitle,
      category: sanitizeText(eventData.category || categories[0]?.name || 'Technical', 60),
      date: eventData.date || new Date().toISOString().slice(0, 10),
      startTime: sanitizeText(eventData.startTime || '10:00 AM', 40),
      endTime: sanitizeText(eventData.endTime || '04:00 PM', 40),
      venue: cleanVenue,
      capacity: Math.max(1, Math.min(10000, Number(eventData.capacity) || 50)),
      registeredCount: 0,
      organizerId: assignedOrg ? assignedOrg.id : currentUser.id,
      organizerName,
      description: sanitizeText(eventData.description, 2000),
      status: ['Approved', 'Pending', 'Rejected'].includes(eventData.status) ? eventData.status : 'Approved',
      lifecycleStatus: EVENT_LIFECYCLE_STATUSES.includes(eventData.lifecycleStatus)
        ? eventData.lifecycleStatus
        : 'Upcoming',
      fee: Math.max(0, Number(eventData.fee) || 0),
      image: cleanImage,
      tags: Array.isArray(eventData.tags)
        ? eventData.tags.map((t) => sanitizeText(t, 40)).filter(Boolean)
        : String(eventData.tags || '')
            .split(',')
            .map((t) => sanitizeText(t, 40))
            .filter(Boolean),
      createdAt: new Date().toISOString()
    };

    setEvents((prev) => [newEvent, ...prev]);
    addToast(`Event "${newEvent.title}" created and saved to database.`, 'success');
    return { success: true, event: newEvent };
  }, [requireRole, userRecords, categories, currentUser, addToast]);

  const adminUpdateEvent = useCallback((eventId, updatedData) => {
    if (!requireRole(ROLES.ADMIN, 'edit events')) return { success: false, error: 'Unauthorized.' };

    const target = events.find((e) => e.id === eventId);
    if (!target) {
      return { success: false, error: 'Event not found.' };
    }

    const cleanTitle = sanitizeText(updatedData.title !== undefined ? updatedData.title : target.title, 150);
    const cleanVenue = sanitizeText(updatedData.venue !== undefined ? updatedData.venue : target.venue, 150);
    if (!cleanTitle || !cleanVenue) {
      return { success: false, error: 'Event title and venue cannot be empty.' };
    }

    const nextCapacity = updatedData.capacity !== undefined
      ? Math.max(1, Math.min(10000, Number(updatedData.capacity) || 1))
      : target.capacity;
    if (nextCapacity < target.registeredCount) {
      return {
        success: false,
        error: `Capacity cannot be lower than current registrations (${target.registeredCount}).`
      };
    }

    const cleanImage = updatedData.image !== undefined
      ? sanitizeImageUrl(updatedData.image)
      : (target.image || '');
    if (updatedData.image && updatedData.image.trim() && !cleanImage) {
      return { success: false, error: 'Cover image URL must be a valid http:// or https:// URL.' };
    }

    const assignedOrg = updatedData.organizerId
      ? userRecords.find((u) => u.id === updatedData.organizerId)
      : null;

    const nextOrganizerName = assignedOrg
      ? assignedOrg.role === ROLES.ADMIN
        ? ADMIN_DISPLAY_NAME
        : assignedOrg.name + (assignedOrg.club ? ` (${assignedOrg.club})` : '')
      : updatedData.organizerName !== undefined
      ? sanitizeText(updatedData.organizerName, 120)
      : target.organizerName;

    const nextTags = Array.isArray(updatedData.tags)
      ? updatedData.tags.map((t) => sanitizeText(t, 40)).filter(Boolean)
      : updatedData.tags !== undefined
      ? String(updatedData.tags)
          .split(',')
          .map((t) => sanitizeText(t, 40))
          .filter(Boolean)
      : target.tags;

    const updatedEvent = {
      ...target,
      ...updatedData,
      title: cleanTitle,
      venue: cleanVenue,
      description: sanitizeText(
        updatedData.description !== undefined ? updatedData.description : target.description,
        2000
      ),
      capacity: nextCapacity,
      fee: updatedData.fee !== undefined ? Math.max(0, Number(updatedData.fee) || 0) : target.fee,
      image: cleanImage,
      status: ['Approved', 'Pending', 'Rejected'].includes(updatedData.status)
        ? updatedData.status
        : target.status,
      lifecycleStatus: EVENT_LIFECYCLE_STATUSES.includes(updatedData.lifecycleStatus)
        ? updatedData.lifecycleStatus
        : (target.lifecycleStatus || 'Upcoming'),
      organizerId: assignedOrg ? assignedOrg.id : (updatedData.organizerId || target.organizerId),
      organizerName: nextOrganizerName,
      tags: nextTags
    };

    setEvents((prev) => prev.map((e) => (e.id === eventId ? updatedEvent : e)));
    addToast(`Event "${updatedEvent.title}" updated permanently.`, 'success');
    return { success: true, event: updatedEvent };
  }, [requireRole, events, userRecords, addToast]);

  const adminUpdateEventLifecycleStatus = useCallback((eventId, lifecycleStatus) => {
    if (!requireRole(ROLES.ADMIN, 'change event status')) return;
    if (!EVENT_LIFECYCLE_STATUSES.includes(lifecycleStatus)) return;

    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, lifecycleStatus } : e))
    );
    addToast(`Event status updated to ${lifecycleStatus}.`, 'success');
  }, [requireRole, addToast]);

  const adminDeleteEvent = useCallback((eventId) => {
    if (!requireRole(ROLES.ADMIN, 'delete events')) return;

    const target = events.find((e) => e.id === eventId);
    if (!target) return;

    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    setRegistrations((prev) => prev.filter((r) => r.eventId !== eventId));
    setAttendance((prev) => prev.filter((a) => a.eventId !== eventId));
    setFeedback((prev) => prev.filter((f) => f.eventId !== eventId));
    addToast(`Event "${target.title}" and its linked records deleted.`, 'info');
  }, [requireRole, events, addToast]);

  const adminAddRegistration = useCallback((eventId, studentUserId) => {
    if (!requireRole(ROLES.ADMIN, 'manage event registrations')) return { success: false };

    const event = events.find((e) => e.id === eventId);
    const student = userRecords.find((u) => u.id === studentUserId);
    if (!event || !student) {
      addToast('Selected event or student was not found.', 'error');
      return { success: false };
    }
    if (student.role !== ROLES.STUDENT) {
      addToast('Only Student accounts can be registered as event attendees.', 'error');
      return { success: false };
    }
    const already = registrations.some(
      (r) => r.eventId === eventId && r.userId === studentUserId && r.status === 'Confirmed'
    );
    if (already) {
      addToast(`${student.name} is already registered for this event.`, 'warning');
      return { success: false };
    }
    if (event.registeredCount >= event.capacity) {
      addToast('Event capacity is full. Increase capacity first to add more attendees.', 'error');
      return { success: false };
    }

    const catPrefix = (event.category || 'CAMPUS').substring(0, 4).toUpperCase();
    const ticketCode = `EVT-${catPrefix}-${Math.floor(10000 + Math.random() * 90000)}`;

    const newReg = {
      id: `reg_${Date.now()}`,
      eventId,
      userId: student.id,
      ticketCode,
      studentName: student.name,
      rollNo: student.rollNo || 'N/A',
      department: student.department || 'General',
      year: 'Admin Enrolled',
      phone: 'Campus Record',
      payment: {
        amount: event.fee ?? 0,
        status: 'Success',
        method: 'Admin Enrollment',
        txnId: `TXN-ADM-${Math.floor(100000 + Math.random() * 900000)}`,
        paidAt: new Date().toISOString()
      },
      registeredAt: new Date().toISOString(),
      status: 'Confirmed'
    };

    setRegistrations((prev) => [newReg, ...prev]);
    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, registeredCount: e.registeredCount + 1 } : e))
    );
    addToast(`Enrolled ${student.name} into "${event.title}".`, 'success');
    return { success: true, registration: newReg };
  }, [requireRole, events, userRecords, registrations, addToast]);

  const adminCancelRegistration = useCallback((registrationId) => {
    if (!requireRole(ROLES.ADMIN, 'manage event registrations')) return;

    const reg = registrations.find((r) => r.id === registrationId);
    if (!reg) return;

    setRegistrations((prev) => {
      if (!prev.some((r) => r.id === registrationId)) return prev;
      return prev.filter((r) => r.id !== registrationId);
    });
    setAttendance((prev) => prev.filter((a) => !(a.eventId === reg.eventId && a.userId === reg.userId)));
    setEvents((prev) =>
      prev.map((e) =>
        e.id === reg.eventId ? { ...e, registeredCount: Math.max(0, e.registeredCount - 1) } : e
      )
    );
    addToast('Registration removed and seat released.', 'info');
  }, [requireRole, registrations, addToast]);

  const adminAddUser = useCallback((userData) => {
    if (!requireRole(ROLES.ADMIN, 'add users')) return { success: false, error: 'Unauthorized.' };

    const role = Object.values(ROLES).includes(userData.role) ? userData.role : ROLES.STUDENT;
    const cleanName = role === ROLES.ADMIN ? ADMIN_DISPLAY_NAME : sanitizeText(userData.name, 100);
    const normalizedEmail = sanitizeText(userData.email, 254).toLowerCase();
    const password = userData.password || '';

    if (!cleanName || !normalizedEmail || !password) {
      return { success: false, error: 'Name, email, and password are required.' };
    }
    if (!isValidEmail(normalizedEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    const pwdCheck = validatePassword(password);
    if (!pwdCheck.valid) {
      return { success: false, error: pwdCheck.error };
    }
    if (userRecords.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { success: false, error: 'An account with this email already exists.' };
    }

    const prefix = role === ROLES.ADMIN ? 'usr_admin' : role === ROLES.ORGANIZER ? 'usr_org' : 'usr_student';
    const newUser = {
      id: `${prefix}_${Date.now()}`,
      name: cleanName,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role,
      department: sanitizeText(userData.department, 100) || 'General',
      status: userData.status === 'Suspended' ? 'Suspended' : 'Active',
      avatar: role === ROLES.ADMIN ? ADMIN_DISPLAY_AVATAR : makeAvatar(cleanName),
      ...(role === ROLES.STUDENT ? { rollNo: sanitizeText(userData.rollNo, 32).toUpperCase() || 'PENDING' } : {}),
      ...(role === ROLES.ORGANIZER ? { club: sanitizeText(userData.club, 100) || 'Campus Club' } : {}),
      ...(role === ROLES.ADMIN ? { title: sanitizeText(userData.title, 100) || 'System Administrator' } : {})
    };

    setUserRecords((prev) => [...prev, newUser]);
    addToast(`${role} "${getDisplayName(newUser)}" added to database.`, 'success');
    return { success: true, user: stripSensitiveUserFields(newUser) };
  }, [requireRole, userRecords, addToast]);

  const adminUpdateUser = useCallback((userId, updates) => {
    if (!requireRole(ROLES.ADMIN, 'edit user details')) return { success: false, error: 'Unauthorized.' };

    const target = userRecords.find((u) => u.id === userId);
    if (!target) {
      return { success: false, error: 'User record not found.' };
    }

    const nextRole = Object.values(ROLES).includes(updates.role) ? updates.role : target.role;
    const cleanName =
      nextRole === ROLES.ADMIN
        ? ADMIN_DISPLAY_NAME
        : sanitizeText(updates.name !== undefined ? updates.name : target.name, 100);
    const normalizedEmail = sanitizeText(updates.email !== undefined ? updates.email : target.email, 254).toLowerCase();
    const nextStatus = updates.status === 'Suspended' ? 'Suspended' : 'Active';

    if (!cleanName || !normalizedEmail) {
      return { success: false, error: 'Name and email cannot be empty.' };
    }
    if (!isValidEmail(normalizedEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    const emailTaken = userRecords.some(
      (u) => u.id !== userId && u.email.toLowerCase() === normalizedEmail
    );
    if (emailTaken) {
      return { success: false, error: 'Another user already uses that email address.' };
    }

    if (userId === currentUser.id && (nextRole !== ROLES.ADMIN || nextStatus !== 'Active')) {
      return {
        success: false,
        error: 'You cannot demote or suspend your own currently active Admin account.'
      };
    }

    if (updates.newPassword) {
      const pwdCheck = validatePassword(updates.newPassword);
      if (!pwdCheck.valid) {
        return { success: false, error: pwdCheck.error };
      }
    }

    const nextDepartment = sanitizeText(updates.department !== undefined ? updates.department : target.department || '', 100);
    const nextRollNo = sanitizeText(updates.rollNo !== undefined ? updates.rollNo : target.rollNo || '', 32).toUpperCase();
    const nextClub = sanitizeText(updates.club !== undefined ? updates.club : target.club || '', 100);
    const nextTitle = sanitizeText(updates.title !== undefined ? updates.title : target.title || '', 100);

    const updatedUser = {
      ...target,
      name: cleanName,
      email: normalizedEmail,
      role: nextRole,
      status: nextStatus,
      department: nextDepartment,
      avatar: nextRole === ROLES.ADMIN ? ADMIN_DISPLAY_AVATAR : makeAvatar(cleanName),
      passwordHash: updates.newPassword ? hashPassword(updates.newPassword) : target.passwordHash,
      rollNo: nextRole === ROLES.STUDENT ? nextRollNo : undefined,
      club: nextRole === ROLES.ORGANIZER ? nextClub : undefined,
      title: nextRole === ROLES.ADMIN ? nextTitle : undefined
    };

    setUserRecords((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));

    const nextOrgDisplayName =
      updatedUser.role === ROLES.ADMIN
        ? ADMIN_DISPLAY_NAME
        : updatedUser.name + (updatedUser.club ? ` (${updatedUser.club})` : '');
    setEvents((prev) =>
      prev.map((evt) =>
        evt.organizerId === userId ? { ...evt, organizerName: nextOrgDisplayName } : evt
      )
    );
    setRegistrations((prev) =>
      prev.map((reg) =>
        reg.userId === userId
          ? {
              ...reg,
              studentName: updatedUser.name,
              rollNo: updatedUser.rollNo || reg.rollNo,
              department: updatedUser.department || reg.department
            }
          : reg
      )
    );
    setFeedback((prev) =>
      prev.map((fb) => (fb.userId === userId ? { ...fb, userName: updatedUser.name } : fb))
    );

    addToast(`Updated ${getDisplayName(updatedUser)} (${updatedUser.role}) across all portals.`, 'success');
    return { success: true, user: stripSensitiveUserFields(updatedUser) };
  }, [requireRole, userRecords, currentUser, addToast]);

  const adminDeleteUser = useCallback((userId) => {
    if (!requireRole(ROLES.ADMIN, 'delete users')) return { success: false };

    if (userId === currentUser.id) {
      addToast('You cannot delete your own active Admin account.', 'warning');
      return { success: false };
    }

    const target = userRecords.find((u) => u.id === userId);
    if (!target) return { success: false };

    const removedEventCounts = {};
    registrations.forEach((r) => {
      if (r.userId === userId && r.status === 'Confirmed') {
        removedEventCounts[r.eventId] = (removedEventCounts[r.eventId] || 0) + 1;
      }
    });

    setUserRecords((prev) => prev.filter((u) => u.id !== userId));
    setRegistrations((prev) => prev.filter((r) => r.userId !== userId));
    setAttendance((prev) => prev.filter((a) => a.userId !== userId));
    setFeedback((prev) => prev.filter((f) => f.userId !== userId));
    if (Object.keys(removedEventCounts).length > 0) {
      setEvents((prev) =>
        prev.map((evt) =>
          removedEventCounts[evt.id]
            ? { ...evt, registeredCount: Math.max(0, evt.registeredCount - removedEventCounts[evt.id]) }
            : evt
        )
      );
    }

    addToast(`User "${getDisplayName(target)}" removed from database.`, 'info');
    return { success: true };
  }, [requireRole, currentUser, userRecords, registrations, addToast]);

  const addCategory = useCallback((name, color = 'indigo', description = '') => {
    if (!requireRole(ROLES.ADMIN, 'create event categories')) return;

    const trimmed = sanitizeText(name, 60);
    if (!trimmed) return;
    const exists = categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      addToast(`Category "${trimmed}" already exists.`, 'error');
      return;
    }
    const newCat = {
      id: `cat_${Date.now()}`,
      name: trimmed,
      color,
      description: sanitizeText(description, 200) || `College ${trimmed} events`
    };
    setCategories((prev) => [...prev, newCat]);
    addToast(`Category "${trimmed}" created successfully.`, 'success');
  }, [requireRole, categories, addToast]);

  const deleteCategory = useCallback((categoryId) => {
    if (!requireRole(ROLES.ADMIN, 'delete event categories')) return;

    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) return;
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    addToast(`Category "${cat.name}" removed.`, 'info');
  }, [requireRole, categories, addToast]);

  const toggleUserStatus = useCallback((userId) => {
    if (!requireRole(ROLES.ADMIN, 'manage user authorization')) return;

    if (userId === currentUser.id) {
      addToast('You cannot suspend your own active Admin session.', 'warning');
      return;
    }

    setUserRecords((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const nextStatus = u.status === 'Active' ? 'Suspended' : 'Active';
          addToast(`User ${getDisplayName(u)} is now ${nextStatus}.`, nextStatus === 'Active' ? 'success' : 'warning');
          return { ...u, status: nextStatus };
        }
        return u;
      })
    );
  }, [requireRole, currentUser, addToast]);

  const contextValue = useMemo(() => ({
    // State (sanitized users without passwordHash)
    users,
    categories,
    events,
    registrations,
    attendance,
    feedback,
    currentUser,
    currentUserId: currentUser?.id || null,
    activeRole,
    isAuthenticated: Boolean(currentUser),
    toasts,
    theme,
    toggleTheme,

    // Toast
    addToast,
    removeToast,

    // Portal Auth & RBAC
    loginForPortal,
    registerStudent,
    registerOrganizer,
    logout,

    // Student
    registerForEvent,
    cancelRegistration,
    submitFeedback,

    // Organizer
    createEvent,
    updateEvent,
    deleteEvent,
    toggleAttendance,

    // Admin
    approveEvent,
    rejectEvent,
    adminCreateEvent,
    adminUpdateEvent,
    adminUpdateEventLifecycleStatus,
    adminDeleteEvent,
    adminAddRegistration,
    adminCancelRegistration,
    adminAddUser,
    adminUpdateUser,
    adminDeleteUser,
    addCategory,
    deleteCategory,
    toggleUserStatus
  }), [
    users, categories, events, registrations, attendance, feedback,
    currentUser, activeRole, toasts, theme, toggleTheme,
    addToast, removeToast,
    loginForPortal, registerStudent, registerOrganizer, logout,
    registerForEvent, cancelRegistration, submitFeedback,
    createEvent, updateEvent, deleteEvent, toggleAttendance,
    approveEvent, rejectEvent, adminCreateEvent, adminUpdateEvent,
    adminUpdateEventLifecycleStatus, adminDeleteEvent, adminAddRegistration,
    adminCancelRegistration, adminAddUser, adminUpdateUser, adminDeleteUser,
    addCategory, deleteCategory, toggleUserStatus
  ]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
