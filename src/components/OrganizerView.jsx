import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Plus,
  Calendar,
  Clock,
  MapPin,
  Users,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock3,
  UserCheck,
  Search,
  X,
  AlertCircle
} from 'lucide-react';

export default function OrganizerView({ onSelectEvent }) {
  const {
    events,
    categories,
    users,
    registrations,
    attendance,
    currentUser,
    createEvent,
    updateEvent,
    deleteEvent,
    toggleAttendance
  } = useApp();

  // Modals state
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [activeAttendanceEventId, setActiveAttendanceEventId] = useState(null);
  const [eventFormError, setEventFormError] = useState('');

  const activeAttendanceEvent = events.find((e) => e.id === activeAttendanceEventId) || null;

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    category: categories[0]?.name || 'Technical',
    date: '2026-12-15',
    startTime: '10:00 AM',
    endTime: '04:00 PM',
    venue: '',
    capacity: 60,
    fee: 0,
    image: '',
    description: '',
    tags: 'Campus, Workshop'
  });

  // Events list - show all events with ownership enforcement on mutations
  const myEvents = events;

  const openCreateModal = () => {
    setEditingEvent(null);
    setEventFormError('');
    setFormData({
      title: '',
      category: categories[0]?.name || 'Technical',
      date: '2026-12-15',
      startTime: '10:00 AM',
      endTime: '04:00 PM',
      venue: '',
      capacity: 60,
      fee: 0,
      image: '',
      description: '',
      tags: 'Campus, Workshop'
    });
    setShowEventForm(true);
  };

  const openEditModal = (evt) => {
    if (evt.organizerId !== currentUser?.id) return;
    setEditingEvent(evt);
    setEventFormError('');
    setFormData({
      title: evt.title,
      category: evt.category,
      date: evt.date,
      startTime: evt.startTime,
      endTime: evt.endTime,
      venue: evt.venue,
      capacity: evt.capacity,
      fee: evt.fee ?? 0,
      image: evt.image || '',
      description: evt.description,
      tags: Array.isArray(evt.tags) ? evt.tags.join(', ') : ''
    });
    setShowEventForm(true);
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    setEventFormError('');
    if (!formData.title.trim() || !formData.venue.trim()) {
      setEventFormError('Event title and venue are required.');
      return;
    }

    const payload = {
      title: formData.title.trim(),
      category: formData.category,
      date: formData.date,
      startTime: formData.startTime,
      endTime: formData.endTime,
      venue: formData.venue.trim(),
      capacity: Number(formData.capacity) || 50,
      fee: Math.max(0, Number(formData.fee) || 0),
      image: (formData.image || '').trim(),
      description: formData.description.trim(),
      tags: formData.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    };

    if (editingEvent && payload.capacity < editingEvent.registeredCount) {
      setEventFormError(`Capacity cannot be lower than current registrations (${editingEvent.registeredCount}).`);
      return;
    }

    const res = editingEvent
      ? updateEvent(editingEvent.id, payload)
      : createEvent(payload);

    if (res && res.success === false) {
      setEventFormError('Unable to save event. Check your title, capacity, or cover image URL.');
      return;
    }

    setShowEventForm(false);
    setEditingEvent(null);
  };

  // Get participants for active attendance event
  const getEventParticipants = (eventId) => {
    const eventRegs = registrations.filter((r) => r.eventId === eventId && r.status === 'Confirmed');
    return eventRegs.map((reg) => {
      const user = users.find((u) => u.id === reg.userId);
      const attRecord = attendance.find((a) => a.eventId === eventId && a.userId === reg.userId);
      return {
        reg,
        user,
        attendanceStatus: attRecord ? attRecord.status : 'Pending'
      };
    });
  };

  const participantsList = activeAttendanceEvent
    ? getEventParticipants(activeAttendanceEvent.id)
    : [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-100 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300 text-xs font-bold mb-2">
            <UserCheck className="w-3.5 h-3.5" /> Event Organizer Dashboard
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
            Manage Campus Events
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create events, view registrations, mark live event attendance, and manage student capacity.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs sm:text-sm font-bold hover:opacity-95 transition shadow-md shadow-cyan-500/20 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Event</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between transition-colors">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Total Events</p>
            <p className="font-display font-black text-3xl text-slate-900 dark:text-white mt-1">{events.length}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-cyan-500 text-white flex items-center justify-center shadow-md shadow-cyan-500/20">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between transition-colors">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Total Booked Seats</p>
            <p className="font-display font-black text-3xl bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent mt-1">
              {events.reduce((acc, curr) => acc + (curr.registeredCount || 0), 0)}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between transition-colors">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Pending Approvals</p>
            <p className="font-display font-black text-3xl bg-gradient-to-r from-amber-600 to-orange-500 bg-clip-text text-transparent mt-1">
              {events.filter((e) => e.status === 'Pending').length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
            <Clock3 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Events Table / List */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">Campus Events Directory</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Manage lifecycle, edit schedule details, or take attendance</p>
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono font-medium">{myEvents.length} events found</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-mono font-bold">
                <th className="py-3 px-4">Event Details</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Schedule & Venue</th>
                <th className="py-3 px-4">Capacity / Booked</th>
                <th className="py-3 px-4">Approval Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {myEvents.map((evt) => {
                const percentFull = Math.min(100, Math.round((evt.registeredCount / evt.capacity) * 100));
                const eventRegCount = registrations.filter((r) => r.eventId === evt.id && r.status === 'Confirmed').length;

                return (
                  <tr key={evt.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{evt.title}</div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{evt.organizerName}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold border bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                        {evt.category}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{evt.date} • {evt.startTime}</div>
                      <div className="text-slate-400 dark:text-slate-500 text-[11px] truncate max-w-[180px]">{evt.venue}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">{evt.registeredCount} / {evt.capacity}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({percentFull}%)</span>
                      </div>
                      <div className="w-24 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 mt-1 overflow-hidden">
                        <div
                          className={`h-1.5 rounded-full ${percentFull >= 90 ? 'bg-rose-500' : 'bg-gradient-to-r from-blue-500 to-cyan-500'}`}
                          style={{ width: `${percentFull}%` }}
                        ></div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            evt.status === 'Approved'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : evt.status === 'Pending'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                          }`}
                        >
                          {evt.status === 'Approved' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : evt.status === 'Pending' ? (
                            <Clock3 className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          {evt.status}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                          {evt.lifecycleStatus || 'Upcoming'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {evt.organizerId === currentUser?.id ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setActiveAttendanceEventId(evt.id)}
                            title="Manage Attendance & Participants"
                            className="px-2.5 py-1 rounded-xl text-xs font-bold bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 hover:bg-cyan-100 transition flex items-center gap-1"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Attendees ({eventRegCount})</span>
                          </button>

                          <button
                            onClick={() => openEditModal(evt)}
                            title="Edit Event"
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              if (window.confirm(`Delete "${evt.title}"?`)) {
                                deleteEvent(evt.id);
                              }
                            }}
                            title="Delete Event"
                            className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                          Other Organizer
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT EVENT MODAL */}
      {showEventForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full my-auto overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                  {editingEvent ? 'Edit Event Details' : 'Create New Campus Event'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {editingEvent
                    ? 'Update schedule or capacity'
                    : 'Submitting will send event to Admin for review & approval.'}
                </p>
              </div>
              <button
                onClick={() => setShowEventForm(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {eventFormError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  {eventFormError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CodeCamp: 3D Game Dev Bootcamp"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    {formData.category && !categories.some((c) => c.name === formData.category) && (
                      <option value={formData.category}>{formData.category}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Capacity (Seats) *</label>
                  <input
                    type="number"
                    min="5"
                    max="1000"
                    required
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Start Time *</label>
                  <input
                    type="text"
                    required
                    placeholder="10:00 AM"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">End Time *</label>
                  <input
                    type="text"
                    required
                    placeholder="04:00 PM"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Venue / Hall *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. APJ Abdul Kalam Auditorium or Lab 202"
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Entry Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.fee}
                    onChange={(e) => setFormData({ ...formData, fee: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Cover Image URL (optional)</label>
                  <input
                    type="url"
                    placeholder="https://example.com/banner.jpg"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Event Description</label>
                <textarea
                  rows={3}
                  placeholder="Provide an overview, prerequisite guidelines, or agenda..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
                ></textarea>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-850 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 -mx-5 -mb-5 mt-4">
                <button
                  type="button"
                  onClick={() => setShowEventForm(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl text-xs font-bold hover:opacity-95 transition shadow-sm"
                >
                  {editingEvent ? 'Save Changes' : 'Submit Event for Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ATTENDANCE & PARTICIPANTS MODAL */}
      {activeAttendanceEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full my-auto overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">Participant Attendance</h3>
                  <span className="text-[10px] font-mono bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 px-2 py-0.5 rounded-md border border-cyan-200 dark:border-cyan-800 font-bold">
                    {activeAttendanceEvent.registeredCount} Registered
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{activeAttendanceEvent.title}</p>
              </div>
              <button
                onClick={() => setActiveAttendanceEventId(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 max-h-[60vh] overflow-y-auto">
              {participantsList.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  No students have registered for this event yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {participantsList.map(({ reg, user, attendanceStatus }) => (
                    <div
                      key={reg.id}
                      className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{user?.name || 'Registered Student'}</span>
                          <span className="text-[10px] font-mono bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-1.5 py-0.2 rounded font-semibold">
                            {reg.ticketCode}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {user?.department || 'Student'} • {user?.rollNo || user?.email}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            attendanceStatus === 'Present'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : attendanceStatus === 'Absent'
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {attendanceStatus}
                        </span>

                        <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-2">
                          <button
                            onClick={() => toggleAttendance(activeAttendanceEvent.id, reg.userId, 'Present')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                              attendanceStatus === 'Present'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            onClick={() => toggleAttendance(activeAttendanceEvent.id, reg.userId, 'Absent')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                              attendanceStatus === 'Absent'
                                ? 'bg-rose-600 text-white'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700'
                            }`}
                          >
                            Absent
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-850 border-t border-slate-100 dark:border-slate-800 text-right">
              <button
                onClick={() => setActiveAttendanceEventId(null)}
                className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
