import { Calendar, Check, Plus, Search, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useGsapReveal } from '../hooks/useGsapReveal';
import { eventsApi, volunteersApi } from '../services/api';
import { formatDate } from '../utils/formatters';

const FALLBACK_EVENTS = [
  {
    title: 'SMIT TechFest 2026',
    month: 'Dec',
    day: '18',
    location: 'Main Auditorium',
    roles: 'Registration, Stage Support, Audio/Visual',
  },
  {
    title: 'Web & Mobile Hackathon',
    month: 'Dec',
    day: '24',
    location: 'Lab Block B',
    roles: 'Check-in Desk, Wi-Fi & Lab Runners',
  },
  {
    title: 'Batch 15 Orientation',
    month: 'Jan',
    day: '06',
    location: 'Campus Courtyard',
    roles: 'Campus Guides, Welcome Kit Distribution',
  },
];

export default function VolunteersPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [searchParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';

  const [volunteers, setVolunteers] = useState([]);
  const [events, setEvents] = useState(FALLBACK_EVENTS);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(!isAdmin && Boolean(searchParams.get('event')));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventSubmitting, setEventSubmitting] = useState(false);
  const [eventError, setEventError] = useState('');

  const [form, setForm] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    event: searchParams.get('event') || 'SMIT TechFest 2026',
    availability: 'Weekdays Afternoon (2 PM - 6 PM)',
    skills: 'Event Coordination',
    notes: '',
  });

  const [eventForm, setEventForm] = useState({
    title: '',
    eventDate: '',
    location: '',
    roles: 'Registration Desk, Stage Support',
    slotsNeeded: 20,
    description: '',
  });

  const containerRef = useGsapReveal('.gsap-vol', [loading, statusFilter]);

  const fetchVolunteers = useCallback(async () => {
    try {
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await volunteersApi.getAll(params);
      setVolunteers(data.volunteers || []);
    } catch {
      // Ignore transient error
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  const fetchEvents = useCallback(async () => {
    try {
      const { data } = await eventsApi.getAll();
      if (Array.isArray(data.events) && data.events.length > 0) {
        setEvents(data.events);
      }
    } catch {
      // Keep fallback events on transient error
    }
  }, []);

  useEffect(() => {
    fetchVolunteers();
  }, [fetchVolunteers]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = ({ module }) => {
      if (module === 'volunteers') fetchVolunteers();
      if (module === 'events') fetchEvents();
    };
    socket.on('record:updated', onUpdate);
    return () => socket.off('record:updated', onUpdate);
  }, [socket, fetchVolunteers, fetchEvents]);

  const openForEvent = (eventTitle) => {
    if (isAdmin) return;
    setForm((f) => ({
      ...f,
      fullName: user?.name || f.fullName,
      email: user?.email || f.email,
      event: eventTitle,
    }));
    setError('');
    setModalOpen(true);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (isAdmin) return;
    setError('');
    setSubmitting(true);
    try {
      await volunteersApi.register(form);
      setModalOpen(false);
      fetchVolunteers();
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    setEventError('');
    setEventSubmitting(true);
    try {
      await eventsApi.create(eventForm);
      setEventModalOpen(false);
      setEventForm({
        title: '',
        eventDate: '',
        location: '',
        roles: 'Registration Desk, Stage Support',
        slotsNeeded: 20,
        description: '',
      });
      fetchEvents();
    } catch (err) {
      setEventError(err.response?.data?.message || 'Failed to create event.');
    } finally {
      setEventSubmitting(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!isAdmin || !id) return;
    try {
      await eventsApi.remove(id);
      setEvents((prev) => prev.filter((evt) => evt._id !== id));
    } catch {
      // Ignore
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      const { data } = await volunteersApi.updateStatus(id, status);
      setVolunteers((prev) => prev.map((v) => (v._id === id ? data.volunteer : v)));
    } catch {
      // Ignore
    }
  };

  const handleDelete = async (id) => {
    try {
      await volunteersApi.remove(id);
      setVolunteers((prev) => prev.filter((v) => v._id !== id));
    } catch {
      // Ignore
    }
  };

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-[#191919]">
            {user.role === 'admin' ? 'Campus Volunteer Roster' : 'Volunteer Opportunities'}
          </h2>
          <p className="text-sm text-[#878787]">
            {user.role === 'admin'
              ? 'Review student & staff volunteer sign-ups, availability, and event approvals.'
              : 'Sign up for upcoming campus events and manage your availability.'}
          </p>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={() => {
              setEventError('');
              setEventModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openForEvent(events[0]?.title || 'SMIT TechFest 2026')}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Register as Volunteer
          </button>
        )}
      </div>

      {/* Upcoming Campus Events (Figma 108 Upcoming Bills aesthetic) */}
      <section className="gsap-vol bg-white rounded-xl border border-[#ECEEEF] p-5">
        <h3 className="text-[15px] font-medium text-[#878787] mb-4">Upcoming Campus Events</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {events.map((evt) => (
            <div
              key={evt.id || evt._id || evt.title}
              className="p-4 rounded-lg border border-[#F3F3F3] bg-[#FAFAFB] flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-lg bg-white border border-[#ECEEEF] flex flex-col items-center justify-center shrink-0">
                  <span className="text-[10px] font-semibold text-[#878787] uppercase">{evt.month}</span>
                  <span className="text-base font-bold text-[#191919] leading-none tabular-nums">
                    {evt.day}
                  </span>
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#191919]">{evt.title}</h4>
                  <p className="text-xs text-[#878787] mt-0.5">{evt.location}</p>
                  <p className="text-xs text-[#525256] mt-1">{evt.roles}</p>
                  {evt.description && (
                    <p className="text-xs text-[#878787] mt-1 line-clamp-2">{evt.description}</p>
                  )}
                </div>
              </div>
              {!isAdmin ? (
                <button
                  type="button"
                  onClick={() => openForEvent(evt.title)}
                  className="w-full h-9 rounded-lg border border-[#ECEEEF] bg-white hover:border-[#299D91] hover:text-[#299D91] text-xs font-semibold text-[#191919] transition-colors cursor-pointer"
                >
                  Sign Up for Event
                </button>
              ) : (
                <div className="flex items-center justify-between pt-2 border-t border-[#ECEEEF]/60 text-xs text-[#878787]">
                  <span className="tabular-nums">{evt.slotsNeeded || 20} volunteer slots</span>
                  {evt.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(evt._id)}
                      aria-label="Delete event"
                      className="p-1 rounded-md text-[#878787] hover:text-[#DC2626] hover:bg-[#FEE2E2]/50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Volunteer Registrations Table */}
      <section className="gsap-vol bg-white rounded-xl border border-[#ECEEEF] overflow-hidden">
        <div className="p-5 border-b border-[#F3F3F3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-5 overflow-x-auto">
            {['All', 'Pending', 'Approved', 'Active', 'Completed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`text-xs font-semibold whitespace-nowrap pb-1.5 border-b-2 transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'border-[#299D91] text-[#299D91]'
                    : 'border-transparent text-[#878787] hover:text-[#191919]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search volunteers or events..."
              className="w-full sm:w-[220px] h-9 pl-3 pr-8 rounded-lg border border-[#ECEEEF] text-xs text-[#191919] focus:outline-none focus:border-[#299D91]"
            />
            <Search className="w-3.5 h-3.5 text-[#878787] absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-11 bg-[#F4F5F7] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : volunteers.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Calendar className="w-8 h-8 text-[#878787] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#191919]">No volunteer registrations yet</p>
            <p className="text-xs text-[#878787] mt-1">
              Register for an upcoming campus event above to submit your availability.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F3F3F3] text-[12px] font-semibold text-[#878787]">
                  <th className="py-3.5 px-5">Volunteer</th>
                  <th className="py-3.5 px-4">Event</th>
                  <th className="py-3.5 px-4">Availability</th>
                  <th className="py-3.5 px-4">Skills</th>
                  <th className="py-3.5 px-4">Submitted</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F3F3] text-[13px]">
                {volunteers.map((v) => (
                  <tr key={v._id} className="hover:bg-[#FAFAFB] transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-[#191919]">{v.fullName}</p>
                      <p className="text-xs text-[#878787]">{v.email}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#191919] whitespace-nowrap">
                      {v.event}
                    </td>
                    <td className="py-3.5 px-4 text-[#525256]">{v.availability}</td>
                    <td className="py-3.5 px-4 text-[#525256]">{v.skills}</td>
                    <td className="py-3.5 px-4 text-[#878787] tabular-nums whitespace-nowrap">
                      {formatDate(v.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge label={v.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {user.role === 'admin' && v.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(v._id, 'Approved')}
                            className="px-2.5 py-1 rounded-md bg-[#E8F5F3] text-[#299D91] hover:bg-[#299D91] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                        )}
                        {user.role === 'admin' && v.status === 'Approved' && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(v._id, 'Active')}
                            className="px-2.5 py-1 rounded-md bg-[#EFF6FF] text-[#0057A8] text-xs font-semibold cursor-pointer"
                          >
                            Mark Active
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(v._id)}
                          aria-label="Remove registration"
                          className="p-1.5 rounded-md text-[#878787] hover:text-[#DC2626] hover:bg-[#FEE2E2]/50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Register Volunteer Modal (Students/Staff only) */}
      {!isAdmin && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Volunteer Registration"
        >
          <form onSubmit={handleRegister} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1">Campus Event</label>
                <select
                  value={form.event}
                  onChange={(e) => setForm((f) => ({ ...f, event: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm bg-white focus:outline-none focus:border-[#299D91]"
                >
                  {events.map((evt) => (
                    <option key={evt.id || evt._id || evt.title} value={evt.title}>
                      {evt.title}
                    </option>
                  ))}
                  {form.event &&
                    !events.some((evt) => evt.title === form.event) &&
                    !['Campus Blood Drive', 'IT Career Fair'].includes(form.event) && (
                      <option value={form.event}>{form.event}</option>
                    )}
                  {!events.some((evt) => evt.title === 'Campus Blood Drive') && (
                    <option value="Campus Blood Drive">Campus Blood Drive</option>
                  )}
                  {!events.some((evt) => evt.title === 'IT Career Fair') && (
                    <option value="IT Career Fair">IT Career Fair</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+92 300 0000000"
                  className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1">Availability</label>
              <input
                type="text"
                required
                value={form.availability}
                onChange={(e) => setForm((f) => ({ ...f, availability: e.target.value }))}
                placeholder="e.g., Weekends Full Day / Mon-Wed 9 AM - 1 PM"
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1">Skills / Preferred Role</label>
              <input
                type="text"
                value={form.skills}
                onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
                placeholder="e.g., Registration Desk, Technical Setup, Crowd Management"
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Registration'}
            </button>
          </form>
        </Modal>
      )}

      {/* Create Event Modal (Admin only) */}
      {isAdmin && (
        <Modal
          isOpen={eventModalOpen}
          onClose={() => setEventModalOpen(false)}
          title="Create Campus Event"
        >
          <form onSubmit={handleCreateEvent} className="space-y-4">
            {eventError && (
              <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-medium">
                {eventError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1">Event Title</label>
              <input
                type="text"
                required
                maxLength={140}
                value={eventForm.title}
                onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Spring Coding Bootcamp"
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1">Event Date</label>
                <input
                  type="date"
                  required
                  value={eventForm.eventDate}
                  onChange={(e) => setEventForm((f) => ({ ...f, eventDate: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#191919] mb-1">Volunteer Slots</label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={eventForm.slotsNeeded}
                  onChange={(e) => setEventForm((f) => ({ ...f, slotsNeeded: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1">Location</label>
              <input
                type="text"
                required
                maxLength={140}
                value={eventForm.location}
                onChange={(e) => setEventForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g., Main Auditorium"
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1">Volunteer Roles</label>
              <input
                type="text"
                maxLength={240}
                value={eventForm.roles}
                onChange={(e) => setEventForm((f) => ({ ...f, roles: e.target.value }))}
                placeholder="e.g., Registration Desk, Stage Support, Audio/Visual"
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1">
                Description <span className="text-[#878787] font-normal">(optional)</span>
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={eventForm.description}
                onChange={(e) => setEventForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Brief details for campus volunteers..."
                className="w-full p-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={eventSubmitting}
              className="w-full h-10 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {eventSubmitting ? 'Creating...' : 'Create Event'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
