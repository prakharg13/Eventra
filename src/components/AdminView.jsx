import React, { useState, useMemo } from 'react';
import { useApp, EVENT_LIFECYCLE_STATUSES } from '../context/AppContext';
import { ROLES, ADMIN_DISPLAY_NAME, getDisplayName, getDisplayAvatar } from '../utils/auth';
import { sanitizeImageUrl } from '../utils/validation';
import {
  ShieldCheck,
  Calendar,
  Clock3,
  Users,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  UserCheck,
  UserX,
  FolderTree,
  Search,
  Edit2,
  X,
  Ticket,
  Image as ImageIcon,
  UserPlus
} from 'lucide-react';

const LIFECYCLE_BADGE_CLASSES = {
  Upcoming: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  Ongoing: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  Completed: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  Cancelled: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
};

export default function AdminView({ onSelectEvent }) {
  const {
    events,
    categories,
    users,
    registrations,
    attendance,
    currentUser,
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
    toggleAttendance,
    addCategory,
    deleteCategory,
    toggleUserStatus
  } = useApp();

  const [activeTab, setActiveTab] = useState('approvals'); // 'approvals' | 'users' | 'events' | 'categories'

  // Category state
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // User Management filter & modal state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [userStatusFilter, setUserStatusFilter] = useState('All');
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userFormError, setUserFormError] = useState('');
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: ROLES.STUDENT,
    department: '',
    rollNo: '',
    club: '',
    title: '',
    status: 'Active',
    password: ''
  });

  // Event Management filter & modal state
  const [eventSearch, setEventSearch] = useState('');
  const [eventLifecycleFilter, setEventLifecycleFilter] = useState('All');
  const [eventApprovalFilter, setEventApprovalFilter] = useState('All');
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [eventFormError, setEventFormError] = useState('');
  const [eventForm, setEventForm] = useState({
    title: '',
    category: categories[0]?.name || 'Technical',
    organizerId: '',
    date: '2026-12-15',
    startTime: '10:00 AM',
    endTime: '04:00 PM',
    venue: '',
    capacity: 100,
    fee: 0,
    image: '',
    description: '',
    tags: '',
    status: 'Approved',
    lifecycleStatus: 'Upcoming'
  });

  // Event Registrations Modal state
  const [managingRegEventId, setManagingRegEventId] = useState(null);
  const [selectedStudentToEnroll, setSelectedStudentToEnroll] = useState('');

  // Derived stats (memoized)
  const pendingEvents = useMemo(() => events.filter((e) => e.status === 'Pending'), [events]);
  const totalRegistrations = useMemo(
    () => registrations.filter((r) => r.status === 'Confirmed').length,
    [registrations]
  );
  const { activeUsersCount, studentCount, organizerCount, adminCount } = useMemo(() => {
    let active = 0;
    let students = 0;
    let organizers = 0;
    let admins = 0;
    for (const u of users) {
      if (u.status === 'Active') active++;
      if (u.role === ROLES.STUDENT) students++;
      else if (u.role === ROLES.ORGANIZER) organizers++;
      else if (u.role === ROLES.ADMIN) admins++;
    }
    return { activeUsersCount: active, studentCount: students, organizerCount: organizers, adminCount: admins };
  }, [users]);

  const categoryEventCounts = useMemo(() => {
    const counts = new Map();
    for (const evt of events) {
      counts.set(evt.category, (counts.get(evt.category) || 0) + 1);
    }
    return counts;
  }, [events]);

  const organizerOptions = useMemo(
    () => users.filter((u) => u.role === ROLES.ORGANIZER || u.role === ROLES.ADMIN),
    [users]
  );

  const studentOptions = useMemo(
    () => users.filter((u) => u.role === ROLES.STUDENT && u.status === 'Active'),
    [users]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = userRoleFilter === 'All' || u.role === userRoleFilter;
      const matchesStatus = userStatusFilter === 'All' || u.status === userStatusFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q) ||
        (u.rollNo || '').toLowerCase().includes(q) ||
        (u.club || '').toLowerCase().includes(q) ||
        (u.title || '').toLowerCase().includes(q);
      return matchesRole && matchesStatus && matchesQuery;
    });
  }, [users, userSearch, userRoleFilter, userStatusFilter]);

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    return events.filter((evt) => {
      const lifecycle = evt.lifecycleStatus || 'Upcoming';
      const matchesLifecycle = eventLifecycleFilter === 'All' || lifecycle === eventLifecycleFilter;
      const matchesApproval = eventApprovalFilter === 'All' || evt.status === eventApprovalFilter;
      const matchesQuery =
        !q ||
        evt.title.toLowerCase().includes(q) ||
        evt.venue.toLowerCase().includes(q) ||
        evt.category.toLowerCase().includes(q) ||
        (evt.organizerName || '').toLowerCase().includes(q);
      return matchesLifecycle && matchesApproval && matchesQuery;
    });
  }, [events, eventSearch, eventLifecycleFilter, eventApprovalFilter]);

  const managingRegEvent = useMemo(
    () => events.find((e) => e.id === managingRegEventId) || null,
    [events, managingRegEventId]
  );

  const managingEventRegistrations = useMemo(() => {
    if (!managingRegEvent) return [];
    return registrations
      .filter((r) => r.eventId === managingRegEvent.id && r.status === 'Confirmed')
      .map((reg) => {
        const user = users.find((u) => u.id === reg.userId);
        const att = attendance.find((a) => a.eventId === managingRegEvent.id && a.userId === reg.userId);
        return {
          reg,
          user,
          attendanceStatus: att ? att.status : 'Pending'
        };
      });
  }, [managingRegEvent, registrations, users, attendance]);

  // Handlers
  const handleAddCategorySubmit = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory(newCatName, 'indigo', newCatDesc);
    setNewCatName('');
    setNewCatDesc('');
  };

  const openAddUserModal = (defaultRole = ROLES.STUDENT) => {
    setEditingUser(null);
    setUserFormError('');
    setUserForm({
      name: '',
      email: '',
      role: defaultRole,
      department: '',
      rollNo: '',
      club: '',
      title: '',
      status: 'Active',
      password: ''
    });
    setShowUserModal(true);
  };

  const openEditUserModal = (u) => {
    setEditingUser(u);
    setUserFormError('');
    setUserForm({
      name: u.name || '',
      email: u.email || '',
      role: u.role || ROLES.STUDENT,
      department: u.department || '',
      rollNo: u.rollNo || '',
      club: u.club || '',
      title: u.title || '',
      status: u.status || 'Active',
      password: ''
    });
    setShowUserModal(true);
  };

  const handleUserSubmit = (e) => {
    e.preventDefault();
    setUserFormError('');

    if (editingUser) {
      const res = adminUpdateUser(editingUser.id, {
        name: userForm.name,
        email: userForm.email,
        role: userForm.role,
        department: userForm.department,
        rollNo: userForm.rollNo,
        club: userForm.club,
        title: userForm.title,
        status: userForm.status,
        newPassword: userForm.password || undefined
      });
      if (!res.success) {
        setUserFormError(res.error);
        return;
      }
    } else {
      const res = adminAddUser(userForm);
      if (!res.success) {
        setUserFormError(res.error);
        return;
      }
    }

    setShowUserModal(false);
    setEditingUser(null);
  };

  const openAddEventModal = () => {
    setEditingEvent(null);
    setEventFormError('');
    setEventForm({
      title: '',
      category: categories[0]?.name || 'Technical',
      organizerId: organizerOptions[0]?.id || currentUser?.id || '',
      date: '2026-12-15',
      startTime: '10:00 AM',
      endTime: '04:00 PM',
      venue: '',
      capacity: 100,
      fee: 0,
      image: '',
      description: '',
      tags: 'Campus, Event',
      status: 'Approved',
      lifecycleStatus: 'Upcoming'
    });
    setShowEventModal(true);
  };

  const openEditEventModal = (evt) => {
    setEditingEvent(evt);
    setEventFormError('');
    setEventForm({
      title: evt.title || '',
      category: evt.category || categories[0]?.name || 'Technical',
      organizerId: evt.organizerId || '',
      date: evt.date || '2026-12-15',
      startTime: evt.startTime || '10:00 AM',
      endTime: evt.endTime || '04:00 PM',
      venue: evt.venue || '',
      capacity: evt.capacity ?? 100,
      fee: evt.fee ?? 0,
      image: evt.image || '',
      description: evt.description || '',
      tags: Array.isArray(evt.tags) ? evt.tags.join(', ') : evt.tags || '',
      status: evt.status || 'Approved',
      lifecycleStatus: evt.lifecycleStatus || 'Upcoming'
    });
    setShowEventModal(true);
  };

  const handleEventSubmit = (e) => {
    e.preventDefault();
    setEventFormError('');
    const res = editingEvent
      ? adminUpdateEvent(editingEvent.id, eventForm)
      : adminCreateEvent(eventForm);

    if (res?.success) {
      setShowEventModal(false);
      setEditingEvent(null);
    } else if (res?.error) {
      setEventFormError(res.error);
    }
  };

  const handleOpenRegistrations = (evt) => {
    setManagingRegEventId(evt.id);
    const enrolledIds = new Set(
      registrations
        .filter((r) => r.eventId === evt.id && r.status === 'Confirmed')
        .map((r) => r.userId)
    );
    const firstAvailable = studentOptions.find((s) => !enrolledIds.has(s.id));
    setSelectedStudentToEnroll(firstAvailable?.id || '');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Admin Dashboard Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-fuchsia-50 dark:bg-fuchsia-950/60 border border-fuchsia-200 dark:border-fuchsia-800 text-fuchsia-700 dark:text-fuchsia-300 text-xs font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" /> ADMIN • Central Campus Administration
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
            ADMIN Management Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Signed in as <strong className="text-slate-800 dark:text-slate-200">{ADMIN_DISPLAY_NAME}</strong> • Manage all students, organizers, admins, events, registrations, and categories across Eventra.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openAddUserModal(ROLES.STUDENT)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition"
          >
            <UserPlus className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
            <span>Add User</span>
          </button>
          <button
            onClick={openAddEventModal}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white text-xs font-bold hover:opacity-95 transition shadow-md shadow-fuchsia-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Total Events</p>
            <p className="font-display font-black text-3xl text-slate-900 dark:text-white mt-1">{events.length}</p>
            <p className="text-[11px] font-medium text-slate-400 mt-0.5">{events.filter((e) => e.status === 'Approved').length} approved</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-500/20">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Pending Approvals</p>
            <p className="font-display font-black text-3xl bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent mt-1">{pendingEvents.length}</p>
            <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 mt-0.5">Awaiting review</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
            <Clock3 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Total Registrations</p>
            <p className="font-display font-black text-3xl bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent mt-1">{totalRegistrations}</p>
            <p className="text-[11px] font-medium text-slate-400 mt-0.5">Confirmed passes</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
            <Ticket className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Active Users</p>
            <p className="font-display font-black text-3xl bg-gradient-to-r from-fuchsia-600 to-pink-500 bg-clip-text text-transparent mt-1">{activeUsersCount}</p>
            <p className="text-[11px] font-medium text-slate-400 mt-0.5">
              {studentCount} Students • {organizerCount} Org • {adminCount} Admin
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-pink-500 text-white flex items-center justify-center shadow-md shadow-fuchsia-500/20">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('approvals')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'approvals'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <span>Pending Approvals</span>
          {pendingEvents.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400 text-amber-950 font-extrabold">
              {pendingEvents.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'users'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Management ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('events')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'events'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Event Management ({events.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'categories'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FolderTree className="w-4 h-4" />
          <span>Categories ({categories.length})</span>
        </button>
      </div>

      {/* TAB 1: PENDING APPROVALS */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">Organizer Event Proposals</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Approved events immediately appear in the student event catalog.
            </span>
          </div>

          {pendingEvents.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-slate-800 dark:text-white text-base">All Caught Up!</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                No pending event approval requests right now. Any newly submitted events from organizers will show up here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-amber-200 dark:border-amber-900/60 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        {evt.category}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">Capacity: {evt.capacity} seats</span>
                    </div>

                    <h4
                      className="font-display font-bold text-slate-900 dark:text-white text-base mb-1 hover:text-violet-600 dark:hover:text-violet-400 cursor-pointer"
                      onClick={() => onSelectEvent(evt)}
                    >
                      {evt.title}
                    </h4>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">{evt.description}</p>

                    <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                      <p>
                        <span className="text-slate-400 dark:text-slate-500">Organizer:</span>{' '}
                        <span className="font-bold text-slate-800 dark:text-slate-200">{evt.organizerName}</span>
                      </p>
                      <p>
                        <span className="text-slate-400 dark:text-slate-500">Schedule:</span>{' '}
                        <span className="font-semibold">{evt.date} • {evt.startTime} - {evt.endTime}</span>
                      </p>
                      <p>
                        <span className="text-slate-400 dark:text-slate-500">Venue:</span>{' '}
                        <span className="font-semibold">{evt.venue}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4 mt-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onSelectEvent(evt)}
                        className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                      >
                        View
                      </button>
                      <button
                        onClick={() => openEditEventModal(evt)}
                        className="text-xs text-slate-600 dark:text-slate-300 hover:underline font-semibold"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => rejectEvent(evt.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 transition text-xs font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>

                      <button
                        onClick={() => approveEvent(evt.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition text-xs font-semibold shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve Event</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                Campus User Directory & RBAC Control
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add, edit, suspend, or remove Students, Organizers, and Admins permanently.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => openAddUserModal(ROLES.STUDENT)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add User</span>
              </button>
            </div>
          </div>

          {/* Search & Role/Status Filters */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'All', label: `All (${users.length})` },
                { key: ROLES.STUDENT, label: `Students (${studentCount})` },
                { key: ROLES.ORGANIZER, label: `Organizers (${organizerCount})` },
                { key: ROLES.ADMIN, label: `Admins (${adminCount})` }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setUserRoleFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    userRoleFilter === tab.key
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, roll, club..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 w-full sm:w-56"
                />
              </div>

              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active Only</option>
                <option value="Suspended">Suspended Only</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-mono font-bold">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Details & Affiliation</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 font-bold text-xs flex items-center justify-center font-display flex-shrink-0">
                              {getDisplayAvatar(u)}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>{getDisplayName(u)}</span>
                                {isSelf && (
                                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-fuchsia-100 dark:bg-fuchsia-950 text-fuchsia-700 dark:text-fuchsia-300">
                                    YOU
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 dark:text-slate-500">{u.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                              u.role === ROLES.ADMIN
                                ? 'bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-800'
                                : u.role === ROLES.ORGANIZER
                                ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800'
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {u.role === ROLES.STUDENT
                              ? u.rollNo || 'No Roll No'
                              : u.role === ROLES.ORGANIZER
                              ? u.club || 'Club Organizer'
                              : u.title || 'Administrator'}
                          </div>
                          <div className="text-[11px] text-slate-400 dark:text-slate-500">
                            {u.department || 'General'}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              u.status === 'Active'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                            }`}
                          >
                            {u.status === 'Active' ? <CheckCircle2 className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                            {u.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openEditUserModal(u)}
                              title="Edit User Details"
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => toggleUserStatus(u.id)}
                              disabled={isSelf}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                                u.status === 'Active'
                                  ? 'border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100'
                                  : 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100'
                              }`}
                            >
                              {u.status === 'Active' ? 'Suspend' : 'Activate'}
                            </button>

                            <button
                              onClick={() => {
                                if (window.confirm(`Permanently delete user "${getDisplayName(u)}" (${u.role})?`)) {
                                  adminDeleteUser(u.id);
                                }
                              }}
                              disabled={isSelf}
                              title="Delete User"
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: EVENT MANAGEMENT */}
      {activeTab === 'events' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                Campus Event Management
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create, edit, delete events, change lifecycle status, and manage student registrations.
              </p>
            </div>
            <button
              onClick={openAddEventModal}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95 transition self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Event</span>
            </button>
          </div>

          {/* Search & Status Filters */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Search title, venue, organizer, category..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={eventLifecycleFilter}
                onChange={(e) => setEventLifecycleFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold"
              >
                <option value="All">All Event Statuses</option>
                {EVENT_LIFECYCLE_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>

              <select
                value={eventApprovalFilter}
                onChange={(e) => setEventApprovalFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold"
              >
                <option value="All">All Approvals</option>
                <option value="Approved">Approved</option>
                <option value="Pending">Pending</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-mono font-bold">
                  <th className="py-3 px-4">Event & Category</th>
                  <th className="py-3 px-4">Organizer</th>
                  <th className="py-3 px-4">Schedule & Venue</th>
                  <th className="py-3 px-4">Registrations</th>
                  <th className="py-3 px-4">Event Status</th>
                  <th className="py-3 px-4">Approval</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No matching events found.
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((evt) => {
                    const lifecycle = evt.lifecycleStatus || 'Upcoming';
                    return (
                      <tr key={evt.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            {sanitizeImageUrl(evt.image) ? (
                              <img
                                src={sanitizeImageUrl(evt.image)}
                                alt={evt.title}
                                loading="lazy"
                                className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 flex-shrink-0"
                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center flex-shrink-0">
                                <ImageIcon className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <button
                                onClick={() => onSelectEvent(evt)}
                                className="font-bold text-slate-900 dark:text-white hover:text-violet-600 dark:hover:text-violet-400 text-left line-clamp-1"
                              >
                                {evt.title}
                              </button>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                {evt.category} • {evt.fee ? `₹${evt.fee}` : 'Free'}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-[160px] truncate">
                          {evt.organizerName}
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {evt.date} • {evt.startTime}
                          </div>
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[160px]">
                            {evt.venue}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleOpenRegistrations(evt)}
                            className="px-2.5 py-1 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 hover:bg-violet-100 transition font-mono font-bold text-[11px]"
                            title="Manage event registrations"
                          >
                            {evt.registeredCount} / {evt.capacity} Manage
                          </button>
                        </td>

                        <td className="py-3 px-4">
                          <select
                            value={lifecycle}
                            onChange={(e) => adminUpdateEventLifecycleStatus(evt.id, e.target.value)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold border focus:outline-none ${LIFECYCLE_BADGE_CLASSES[lifecycle] || LIFECYCLE_BADGE_CLASSES.Upcoming}`}
                          >
                            {EVENT_LIFECYCLE_STATUSES.map((st) => (
                              <option key={st} value={st} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              evt.status === 'Approved'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : evt.status === 'Pending'
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                            }`}
                          >
                            {evt.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {evt.status === 'Pending' && (
                              <>
                                <button
                                  onClick={() => approveEvent(evt.id)}
                                  className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => rejectEvent(evt.id)}
                                  className="px-2 py-1 bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 rounded-lg text-[10px] font-bold transition"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => openEditEventModal(evt)}
                              title="Edit Event"
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`Permanently delete "${evt.title}" and all its registrations?`)) {
                                  adminDeleteEvent(evt.id);
                                }
                              }}
                              title="Delete Event"
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-base mb-1">Add Category</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Create new campus event categories</p>

              <form onSubmit={handleAddCategorySubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="New category name (e.g. Literary)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <input
                  type="text"
                  placeholder="Short description"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold rounded-xl hover:opacity-95 transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-2.5">
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-base mb-2">
                Existing Event Categories ({categories.length})
              </h3>
              {categories.map((cat) => {
                const eventCount = categoryEventCounts.get(cat.name) || 0;
                return (
                  <div
                    key={cat.id}
                    className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">{cat.name}</span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">({eventCount} events)</span>
                      </div>
                      {cat.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{cat.description}</p>
                      )}
                    </div>

                    <button
                      onClick={() => deleteCategory(cat.id)}
                      title="Remove category"
                      className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT USER MODAL */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full my-auto overflow-hidden text-slate-900 dark:text-slate-100">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  {editingUser ? `Edit User: ${getDisplayName(editingUser)}` : 'Add New Campus User'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Changes save permanently and reflect across all portals.
                </p>
              </div>
              <button
                onClick={() => setShowUserModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUserSubmit} className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
              {userFormError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  {userFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={userForm.role === ROLES.ADMIN ? ADMIN_DISPLAY_NAME : userForm.name}
                    disabled={userForm.role === ROLES.ADMIN}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-70 disabled:font-bold"
                  />
                  {userForm.role === ROLES.ADMIN && (
                    <p className="text-[10px] text-fuchsia-600 dark:text-fuchsia-400 mt-1 font-medium">
                      Fixed display name for Admin accounts.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Role *</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setUserForm({
                        ...userForm,
                        role: nextRole,
                        name: nextRole === ROLES.ADMIN ? ADMIN_DISPLAY_NAME : (userForm.name === ADMIN_DISPLAY_NAME ? '' : userForm.name)
                      });
                    }}
                    disabled={editingUser?.id === currentUser?.id}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-60"
                  >
                    <option value={ROLES.STUDENT}>Student</option>
                    <option value={ROLES.ORGANIZER}>Organizer</option>
                    <option value={ROLES.ADMIN}>Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Account Status *</label>
                  <select
                    value={userForm.status}
                    onChange={(e) => setUserForm({ ...userForm, status: e.target.value })}
                    disabled={editingUser?.id === currentUser?.id}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-60"
                  >
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Department</label>
                  <input
                    type="text"
                    value={userForm.department}
                    onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                    placeholder="e.g., Computer Science"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                {userForm.role === ROLES.STUDENT && (
                  <div>
                    <label className="block text-xs font-bold mb-1">Roll Number</label>
                    <input
                      type="text"
                      value={userForm.rollNo}
                      onChange={(e) => setUserForm({ ...userForm, rollNo: e.target.value })}
                      placeholder="e.g., 22CS1045"
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                    />
                  </div>
                )}

                {userForm.role === ROLES.ORGANIZER && (
                  <div>
                    <label className="block text-xs font-bold mb-1">Club / Committee</label>
                    <input
                      type="text"
                      value={userForm.club}
                      onChange={(e) => setUserForm({ ...userForm, club: e.target.value })}
                      placeholder="e.g., Coding Club Lead"
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                )}

                {userForm.role === ROLES.ADMIN && (
                  <div>
                    <label className="block text-xs font-bold mb-1">Admin Title</label>
                    <input
                      type="text"
                      value={userForm.title}
                      onChange={(e) => setUserForm({ ...userForm, title: e.target.value })}
                      placeholder="e.g., Dean of Student Affairs"
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  {editingUser ? 'Reset Password (optional, min 6 chars)' : 'Password * (min 6 chars)'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={editingUser && !userForm.password ? undefined : 6}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  placeholder={editingUser ? 'Leave blank to keep existing password' : 'Set initial password'}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold hover:opacity-95 transition shadow-sm"
                >
                  {editingUser ? 'Save User Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT EVENT MODAL */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-xl w-full my-auto overflow-hidden text-slate-900 dark:text-slate-100">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  {editingEvent ? `Edit Event: ${editingEvent.title}` : 'Create New Event (Admin)'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Updated event details sync across Student, Organizer, and Admin portals.
                </p>
              </div>
              <button
                onClick={() => setShowEventModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEventSubmit} className="p-5 space-y-3.5 max-h-[76vh] overflow-y-auto">
              {eventFormError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  {eventFormError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Category *</label>
                  <select
                    value={eventForm.category}
                    onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                    {eventForm.category && !categories.some((c) => c.name === eventForm.category) && (
                      <option value={eventForm.category}>{eventForm.category}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Assigned Organizer</label>
                  <select
                    value={eventForm.organizerId}
                    onChange={(e) => setEventForm({ ...eventForm, organizerId: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {organizerOptions.map((org) => (
                      <option key={org.id} value={org.id}>
                        {getDisplayName(org)} ({org.role})
                      </option>
                    ))}
                    {eventForm.organizerId && !organizerOptions.some((o) => o.id === eventForm.organizerId) && (
                      <option value={eventForm.organizerId}>Current Assigned Organizer</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={eventForm.date}
                    onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Start Time *</label>
                  <input
                    type="text"
                    required
                    value={eventForm.startTime}
                    onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">End Time *</label>
                  <input
                    type="text"
                    required
                    value={eventForm.endTime}
                    onChange={(e) => setEventForm({ ...eventForm, endTime: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold mb-1">Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={eventForm.capacity}
                    onChange={(e) => setEventForm({ ...eventForm, capacity: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold mb-1">Entry Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={eventForm.fee}
                    onChange={(e) => setEventForm({ ...eventForm, fee: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={eventForm.tags}
                    onChange={(e) => setEventForm({ ...eventForm, tags: e.target.value })}
                    placeholder="AI, Coding"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Venue / Location *</label>
                <input
                  type="text"
                  required
                  value={eventForm.venue}
                  onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Event Status *</label>
                  <select
                    value={eventForm.lifecycleStatus}
                    onChange={(e) => setEventForm({ ...eventForm, lifecycleStatus: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {EVENT_LIFECYCLE_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Approval Status *</label>
                  <select
                    value={eventForm.status}
                    onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="Approved">Approved</option>
                    <option value="Pending">Pending</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Cover Image URL (optional)</label>
                <input
                  type="url"
                  value={eventForm.image}
                  onChange={(e) => setEventForm({ ...eventForm, image: e.target.value })}
                  placeholder="https://example.com/event-banner.jpg"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
                {sanitizeImageUrl(eventForm.image) && (
                  <img
                    src={sanitizeImageUrl(eventForm.image)}
                    alt="Event cover preview"
                    className="mt-2 w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white text-xs font-bold hover:opacity-95 transition shadow-sm"
                >
                  {editingEvent ? 'Save Event Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGE EVENT REGISTRATIONS MODAL */}
      {managingRegEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full my-auto overflow-hidden text-slate-900 dark:text-slate-100">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  Manage Registrations • {managingRegEvent.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {managingRegEvent.registeredCount} / {managingRegEvent.capacity} seats booked
                </p>
              </div>
              <button
                onClick={() => setManagingRegEventId(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[68vh] overflow-y-auto">
              {/* Enroll Student Row */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select
                  value={selectedStudentToEnroll}
                  onChange={(e) => setSelectedStudentToEnroll(e.target.value)}
                  className="flex-1 text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="">Select active student to enroll...</option>
                  {studentOptions.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.rollNo || st.email})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedStudentToEnroll}
                  onClick={() => adminAddRegistration(managingRegEvent.id, selectedStudentToEnroll)}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold disabled:opacity-50 transition"
                >
                  Enroll Student
                </button>
              </div>

              {managingEventRegistrations.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No confirmed student registrations for this event yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {managingEventRegistrations.map(({ reg, user, attendanceStatus }) => (
                    <div
                      key={reg.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{user?.name || reg.studentName || 'Student'}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                            {reg.ticketCode}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {user?.rollNo || reg.rollNo} • {user?.department || reg.department}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleAttendance(managingRegEvent.id, reg.userId, 'Present')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                            attendanceStatus === 'Present'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Present
                        </button>
                        <button
                          onClick={() => toggleAttendance(managingRegEvent.id, reg.userId, 'Absent')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                            attendanceStatus === 'Absent'
                              ? 'bg-rose-600 text-white'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Absent
                        </button>
                        <button
                          onClick={() => adminCancelRegistration(reg.id)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-850 border-t border-slate-100 dark:border-slate-800 text-right">
              <button
                onClick={() => setManagingRegEventId(null)}
                className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
