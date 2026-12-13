import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import QRCodeSample from './QRCodeSample';
import { sanitizeImageUrl, isValidPhone, isValidUpiId } from '../utils/validation';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  User,
  Users,
  Ticket,
  Star,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Tag,
  MessageSquare,
  CreditCard,
  Smartphone,
  Wallet,
  Check,
  Loader2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck
} from 'lucide-react';

export default function EventModal({ event: initialEvent, onClose }) {
  const {
    events,
    currentUser,
    activeRole,
    registrations,
    registerForEvent,
    cancelRegistration,
    feedback,
    submitFeedback
  } = useApp();

  const event = events.find((e) => e.id === initialEvent?.id) || initialEvent;

  // Registration modal flow states: 'view' | 'student-details' | 'payment'
  const [step, setStep] = useState('view');
  const [isProcessing, setIsProcessing] = useState(false);
  const [modalError, setModalError] = useState('');
  const paymentTimerRef = useRef(null);

  // Student details form state
  const [studentForm, setStudentForm] = useState({
    name: currentUser?.name || '',
    rollNo: currentUser?.rollNo || '22CS1045',
    department: currentUser?.department || 'Computer Science & Engineering',
    year: '3rd Year / Sem 5',
    phone: '+91 98765 43210'
  });

  // Dummy payment form state
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('student@okcampus');

  // Feedback form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmittingFb, setIsSubmittingFb] = useState(false);

  // Reset transient modal state on event change and clean up payment timer on unmount
  useEffect(() => {
    setStep('view');
    setModalError('');
    setIsProcessing(false);
    setComment('');
  }, [event?.id]);

  useEffect(() => {
    return () => {
      if (paymentTimerRef.current) {
        clearTimeout(paymentTimerRef.current);
      }
    };
  }, []);

  if (!event) return null;

  // Check if current user is registered
  const myRegistration = registrations.find(
    (r) => r.eventId === event.id && r.userId === currentUser?.id && r.status === 'Confirmed'
  );

  const eventFee = event.fee ?? 150;
  const eventLifecycle = event.lifecycleStatus || 'Upcoming';
  const isLifecycleClosed = eventLifecycle === 'Cancelled' || eventLifecycle === 'Completed';
  const seatsLeft = Math.max(0, event.capacity - event.registeredCount);
  const percentFull = Math.min(100, Math.round((event.registeredCount / event.capacity) * 100));

  // Get feedback for this event
  const eventFeedback = feedback.filter((f) => f.eventId === event.id);

  const handleStartRegistration = () => {
    setModalError('');
    setStep('student-details');
  };

  const handleProceedToPayment = (e) => {
    e.preventDefault();
    setModalError('');
    if (!studentForm.name.trim() || !studentForm.rollNo.trim() || !studentForm.department.trim()) {
      setModalError('Name, roll number, and department are required.');
      return;
    }
    if (!isValidPhone(studentForm.phone)) {
      setModalError('Please enter a valid contact phone number (7-15 digits).');
      return;
    }

    if (eventFee === 0) {
      const res = registerForEvent(event.id, studentForm, {
        method: 'Free Event Pass'
      });
      if (res?.success) {
        setStep('view');
      }
    } else {
      setStep('payment');
    }
  };

  const handleCompletePayment = () => {
    if (isProcessing) return;
    setModalError('');
    if (paymentMethod === 'UPI' && !isValidUpiId(upiId)) {
      setModalError('Please enter a valid UPI ID (e.g., student@okcampus).');
      return;
    }

    setIsProcessing(true);
    paymentTimerRef.current = setTimeout(() => {
      paymentTimerRef.current = null;
      registerForEvent(event.id, studentForm, {
        method: paymentMethod
      });
      setIsProcessing(false);
      setStep('view');
    }, 850);
  };

  const handleFeedbackSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setIsSubmittingFb(true);
    submitFeedback(event.id, rating, comment);
    setComment('');
    setIsSubmittingFb(false);
  };

  const getCategoryBadgeClass = (category) => {
    switch (category) {
      case 'Technical':
        return 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800';
      case 'Cultural':
        return 'bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-800';
      case 'Workshop':
        return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'Sports':
        return 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'Seminar':
        return 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full my-auto overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="relative p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-indigo-50/30 dark:from-slate-900 dark:to-slate-850">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 rounded-full hover:bg-white/80 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeClass(event.category)}`}>
              {event.category}
            </span>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-900 dark:bg-slate-800 text-white border border-slate-700">
              {eventFee === 0 ? 'Free Entry' : `₹${eventFee} Entry Fee`}
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${event.status === 'Approved'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
            >
              {event.status}
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full border bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800">
              {eventLifecycle}
            </span>
          </div>

          {sanitizeImageUrl(event.image) && (
            <div className="mb-3 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-700">
              <img
                src={sanitizeImageUrl(event.image)}
                alt={event.title}
                className="w-full h-44 object-cover"
                onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
              />
            </div>
          )}

          <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white leading-snug pr-8">
            {event.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-slate-400" />
            Organized by <span className="font-semibold text-slate-700 dark:text-slate-300">{event.organizerName}</span>
          </p>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[72vh] overflow-y-auto">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
              {modalError}
            </div>
          )}

          {/* STEP 1: STUDENT DETAILS FORM */}
          {step === 'student-details' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center">1</span>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Verify Student Details</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">Step 1 of 2</span>
              </div>

              <form onSubmit={handleProceedToPayment} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={studentForm.name}
                      onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">College Roll No / Student ID *</label>
                    <input
                      type="text"
                      required
                      value={studentForm.rollNo}
                      onChange={(e) => setStudentForm({ ...studentForm, rollNo: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Department / Branch *</label>
                    <input
                      type="text"
                      required
                      value={studentForm.department}
                      onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Academic Year / Semester *</label>
                    <select
                      value={studentForm.year}
                      onChange={(e) => setStudentForm({ ...studentForm, year: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option>1st Year (Freshman)</option>
                      <option>2nd Year (Sophomore)</option>
                      <option>3rd Year / Sem 5</option>
                      <option>4th Year (Senior)</option>
                      <option>Postgraduate / M.Tech</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">WhatsApp / Contact Number *</label>
                  <input
                    type="tel"
                    required
                    value={studentForm.phone}
                    onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 font-mono"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Ticket pass and venue updates will be linked to this number.</p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setStep('view')}
                    className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white rounded-xl text-xs font-bold hover:opacity-95 transition flex items-center gap-1.5 shadow-md shadow-violet-500/20"
                  >
                    <span>{eventFee === 0 ? 'Confirm Free Registration' : `Proceed to Payment (₹${eventFee})`}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 2: DUMMY PAYMENT SYSTEM */}
          {step === 'payment' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center">2</span>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Campus Payment Gateway (Demo)</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">Step 2 of 2</span>
              </div>

              {/* Amount Breakdown Card */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs">
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Event Pass Fee</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">₹{eventFee}.00</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Student Innovation Subsidy</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">- ₹0.00</span>
                </div>
                <div className="flex justify-between py-1.5 border-t border-slate-200 dark:border-slate-700 mt-1 font-bold text-sm text-slate-900 dark:text-white">
                  <span>Total Payable</span>
                  <span className="text-violet-600 dark:text-violet-400 font-display">₹{eventFee}.00</span>
                </div>
              </div>

              {/* Payment Methods */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Select Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${paymentMethod === 'UPI'
                        ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/50 text-violet-950 dark:text-violet-200 font-bold shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                      }`}
                  >
                    <Smartphone className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                    <span className="text-xs">UPI / GPay</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CampusCard')}
                    className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${paymentMethod === 'CampusCard'
                        ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/50 text-violet-950 dark:text-violet-200 font-bold shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                      }`}
                  >
                    <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs">Campus Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Card')}
                    className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${paymentMethod === 'Card'
                        ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/50 text-violet-950 dark:text-violet-200 font-bold shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                      }`}
                  >
                    <CreditCard className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="text-xs">Debit / Credit</span>
                  </button>
                </div>
              </div>

              {/* Payment details input preview */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                {paymentMethod === 'UPI' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">Virtual Payment Address (VPA / UPI ID)</label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                    />
                  </div>
                )}
                {paymentMethod === 'CampusCard' && (
                  <p className="text-slate-600 dark:text-slate-300">
                    Linked to Student Roll <strong className="text-slate-900 dark:text-white font-mono">{studentForm.rollNo}</strong>. Balance: ₹1,450.00.
                  </p>
                )}
                {paymentMethod === 'Card' && (
                  <div className="text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Demo 128-bit Encrypted Campus Checkout (No real money deducted)</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setStep('student-details')}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleCompletePayment}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold active:scale-95 transition flex items-center gap-2 shadow-md shadow-emerald-600/20"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying Payment...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Simulate Pay ₹{eventFee} & Get Pass</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* NORMAL VIEW: EVENT DETAILS & PASS */}
          {step === 'view' && (
            <>
              {/* Key Info Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase font-mono">Date</p>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{event.date}</p>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-fuchsia-100 dark:bg-fuchsia-950/60 text-fuchsia-700 dark:text-fuchsia-300 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase font-mono">Timing</p>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{event.startTime} - {event.endTime}</p>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-slate-400 uppercase font-mono">Venue</p>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate" title={event.venue}>{event.venue}</p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 font-mono">About The Event</h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50/70 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                  {event.description}
                </p>
              </div>

              {/* Capacity Progress Bar */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-slate-400" />
                    Capacity & Availability
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white font-mono">
                    {event.registeredCount} / {event.capacity} booked ({seatsLeft} remaining)
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${percentFull >= 95 ? 'bg-rose-500' : 'bg-gradient-to-r from-violet-500 to-fuchsia-500'
                      }`}
                    style={{ width: `${percentFull}%` }}
                  ></div>
                </div>
              </div>

              {/* Student Registration Flow / Pass Display */}
              {activeRole === 'Student' && currentUser?.role === 'Student' && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-5">
                  {myRegistration ? (
                    /* DIGITAL TICKET PASS WITH REALISTIC SAMPLE QR CODE */
                    <div className="bg-gradient-to-br from-violet-50/90 via-white to-fuchsia-50/50 dark:from-slate-900 dark:via-violet-950/20 dark:to-slate-900 border-2 border-violet-200 dark:border-violet-800 rounded-3xl p-5 shadow-sm relative overflow-hidden">
                      <div className="flex items-center justify-between mb-4 border-b border-violet-100 dark:border-violet-900/60 pb-3">
                        <div className="flex items-center gap-2">
                          <Ticket className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                          <div>
                            <span className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white block">
                              Official College Event Pass
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Scan at entrance for automated check-in</span>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-bold bg-violet-600 text-white px-2.5 py-1 rounded-lg shadow-xs">
                          {myRegistration.ticketCode}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
                        {/* Attendee Info */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs w-full">
                          <div>
                            <p className="text-slate-400 dark:text-slate-500 font-mono text-[10px] uppercase">Attendee Name</p>
                            <p className="font-bold text-slate-900 dark:text-white">{myRegistration.studentName || currentUser?.name}</p>
                          </div>
                          <div>
                            <p className="text-slate-400 dark:text-slate-500 font-mono text-[10px] uppercase">Roll & Branch</p>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">
                              {myRegistration.rollNo || currentUser?.rollNo} • {myRegistration.department || currentUser?.department}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-400 dark:text-slate-500 font-mono text-[10px] uppercase">Registration</p>
                            <p className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed & Active
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-400 dark:text-slate-500 font-mono text-[10px] uppercase">Payment</p>
                            <p className="font-semibold text-violet-600 dark:text-violet-400">
                              {myRegistration.payment
                                ? `₹${myRegistration.payment.amount} Paid (${myRegistration.payment.method})`
                                : `₹${eventFee} Paid via UPI`}
                            </p>
                          </div>
                        </div>

                        {/* SAMPLE QR CODE */}
                        <div className="flex flex-col items-center flex-shrink-0">
                          <QRCodeSample code={myRegistration.ticketCode} size={110} />
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                            <QrCode className="w-3 h-3 text-violet-500" /> SCAN ME
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-violet-100 dark:border-violet-900/60 pt-3 mt-4">
                        <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                          TXN: {myRegistration.payment?.txnId || 'TXN-CAMPUS-94218'}
                        </span>

                        <button
                          onClick={() => cancelRegistration(myRegistration.id)}
                          className="text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 transition font-semibold"
                        >
                          Cancel Registration
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Registration Trigger */
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-violet-50/60 dark:bg-slate-800/60 p-4 rounded-2xl border border-violet-100 dark:border-slate-700">
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="font-display text-sm font-bold text-slate-900 dark:text-white">Reserve Your Spot</h5>
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 font-mono">
                            {eventFee === 0 ? 'Free Pass' : `₹${eventFee} Entry`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Requires student detail verification and demo payment simulation.
                        </p>
                      </div>
                      <button
                        onClick={handleStartRegistration}
                        disabled={seatsLeft === 0 || event.status !== 'Approved' || isLifecycleClosed || currentUser?.status === 'Suspended'}
                        className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-xs transition shadow-sm ${seatsLeft === 0 || isLifecycleClosed
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                            : event.status !== 'Approved'
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 cursor-not-allowed'
                              : currentUser?.status === 'Suspended'
                                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 cursor-not-allowed'
                                : 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:opacity-95 active:scale-95 shadow-md shadow-violet-500/20'
                          }`}
                      >
                        {isLifecycleClosed
                          ? `Event ${eventLifecycle}`
                          : seatsLeft === 0
                            ? 'Sold Out'
                            : event.status !== 'Approved'
                              ? 'Pending Approval'
                              : currentUser?.status === 'Suspended'
                                ? 'Account Suspended'
                                : 'Register for Event'}
                      </button>
                    </div>
                  )}

                  {/* Feedback Form for registered attendees */}
                  {myRegistration && (
                    <div className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5 font-mono">
                        <MessageSquare className="w-4 h-4 text-violet-500" />
                        Share Your Feedback
                      </h4>
                      <form onSubmit={handleFeedbackSubmit} className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Your Rating:</span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                type="button"
                                key={star}
                                onClick={() => setRating(star)}
                                className="p-1 hover:scale-110 transition"
                              >
                                <Star
                                  className={`w-5 h-5 ${star <= rating
                                      ? 'text-amber-400 fill-amber-400'
                                      : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                />
                              </button>
                            ))}
                          </div>
                          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 ml-1">({rating} / 5)</span>
                        </div>

                        <textarea
                          rows={2}
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="Share your thoughts about the speakers, venue, or organization..."
                          className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none text-slate-800 dark:text-slate-100"
                          required
                        ></textarea>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={isSubmittingFb || !comment.trim()}
                            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold transition disabled:opacity-50 shadow-xs"
                          >
                            Submit Review
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* Public Feedback & Reviews */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 font-mono">
                  Attendee Feedback ({eventFeedback.length})
                </h4>

                {eventFeedback.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic bg-slate-50/50 dark:bg-slate-800/30 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                    No feedback submitted yet. Be the first participant to leave a review!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {eventFeedback.map((fb) => (
                      <div key={fb.id} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{fb.userName}</span>
                          <div className="flex items-center gap-0.5">
                            {[...Array(fb.rating)].map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            ))}
                          </div>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">{fb.comment}</p>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block font-mono">
                          {new Date(fb.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-850 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">Eventra Secure Campus System</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
