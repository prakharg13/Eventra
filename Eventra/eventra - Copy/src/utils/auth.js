export const ROLES = {
  STUDENT: 'Student',
  ORGANIZER: 'Organizer',
  ADMIN: 'Admin'
};

export const ADMIN_DISPLAY_NAME = 'ADMIN';
export const ADMIN_DISPLAY_AVATAR = 'AD';

export function getDisplayName(user) {
  if (!user) return '';
  if (user.role === ROLES.ADMIN) return ADMIN_DISPLAY_NAME;
  return user.name || '';
}

export function getDisplayAvatar(user) {
  if (!user) return 'US';
  if (user.role === ROLES.ADMIN) return ADMIN_DISPLAY_AVATAR;
  return user.avatar || 'US';
}

export const PORTAL_CONFIG = {
  [ROLES.STUDENT]: {
    role: ROLES.STUDENT,
    label: 'Student Portal',
    shortLabel: 'Student',
    portalPath: '/student',
    loginPath: '/student/login',
    registerPath: '/student/register',
    allowRegistration: true,
    accent: 'violet'
  },
  [ROLES.ORGANIZER]: {
    role: ROLES.ORGANIZER,
    label: 'Organizer Portal',
    shortLabel: 'Organizer',
    portalPath: '/organizer',
    loginPath: '/organizer/login',
    registerPath: '/organizer/register',
    allowRegistration: true,
    accent: 'cyan'
  },
  [ROLES.ADMIN]: {
    role: ROLES.ADMIN,
    label: 'Admin Portal',
    shortLabel: 'Admin',
    portalPath: '/admin',
    loginPath: '/admin/login',
    registerPath: null,
    allowRegistration: false,
    accent: 'fuchsia'
  }
};

/**
 * Pure-JS salted iterative digest so password verification works reliably
 * across both localhost and plain-HTTP LAN origins (where crypto.subtle may be unavailable).
 */
function computeSaltedDigest(password, salt) {
  const input = `${salt}::${password}::eventra-rbac-v2`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;

  for (let round = 0; round < 64; round++) {
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i) ^ (round * 13);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ ((c << 3) | round), 0x85ebca6b) >>> 0;
      h3 = Math.imul(h3 + h1 + c, 0xc2b2ae35) >>> 0;
      h4 = Math.imul(h4 ^ (h2 >>> 5) ^ c, 0x27d4eb2f) >>> 0;
    }
    h1 ^= h3 >>> 11;
    h2 ^= h4 >>> 7;
  }

  return [h1, h2, h3, h4]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function hashPassword(password, customSalt) {
  const salt =
    customSalt ||
    (typeof crypto !== 'undefined' && crypto.getRandomValues
      ? Array.from(crypto.getRandomValues(new Uint8Array(8)))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')
      : `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`);

  return `${salt}:${computeSaltedDigest(password, salt)}`;
}

export function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedDigest] = storedHash.split(':');
  if (!salt || !expectedDigest) return false;
  const actualDigest = computeSaltedDigest(password, salt);

  if (actualDigest.length !== expectedDigest.length) return false;
  let diff = 0;
  for (let i = 0; i < actualDigest.length; i++) {
    diff |= actualDigest.charCodeAt(i) ^ expectedDigest.charCodeAt(i);
  }
  return diff === 0;
}

export function generateSessionToken() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `tok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function normalizePathname(pathname) {
  if (!pathname || pathname === '/') return '/';
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

/**
 * Resolves a browser URL pathname into an explicit route descriptor.
 */
export function resolveRoute(pathname) {
  const path = normalizePathname(pathname).toLowerCase();

  if (path === '/') {
    return { type: 'hub', path };
  }

  if (path === '/student' || path === '/student/portal') {
    return { type: 'portal', role: ROLES.STUDENT, path };
  }
  if (path === '/student/login') {
    return { type: 'auth', role: ROLES.STUDENT, mode: 'login', path };
  }
  if (path === '/student/register') {
    return { type: 'auth', role: ROLES.STUDENT, mode: 'register', path };
  }

  if (path === '/organizer' || path === '/organizer/portal') {
    return { type: 'portal', role: ROLES.ORGANIZER, path };
  }
  if (path === '/organizer/login') {
    return { type: 'auth', role: ROLES.ORGANIZER, mode: 'login', path };
  }
  if (path === '/organizer/register') {
    return { type: 'auth', role: ROLES.ORGANIZER, mode: 'register', path };
  }

  if (path === '/admin' || path === '/admin/portal') {
    return { type: 'portal', role: ROLES.ADMIN, path };
  }
  if (path === '/admin/login') {
    return { type: 'auth', role: ROLES.ADMIN, mode: 'login', path };
  }
  if (path === '/admin/register') {
    return { type: 'blocked-admin-register', role: ROLES.ADMIN, path };
  }

  return { type: 'not-found', path };
}
