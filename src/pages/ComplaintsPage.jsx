import {
  FileText,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useGsapReveal } from '../hooks/useGsapReveal';
import { chatApi, complaintsApi } from '../services/api';
import { formatDate, getSafeMediaUrl } from '../utils/formatters';

const CATEGORIES = [
  'All',
  'Internet',
  'Electricity',
  'Water',
  'Maintenance',
  'Cleanliness',
  'Lab Equipment',
  'Other',
];

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export default function ComplaintsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('All');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [adminStatus, setAdminStatus] = useState('In Progress');
  const [adminNotes, setAdminNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    category: 'Internet',
    priority: 'Medium',
    location: '',
    description: '',
    attachment: null,
  });

  const containerRef = useGsapReveal('.gsap-comp', [loading, statusTab]);

  const fetchComplaints = useCallback(async () => {
    try {
      const params = {};
      if (statusTab !== 'All') params.status = statusTab;
      if (category !== 'All') params.category = category;
      if (search.trim()) params.search = search.trim();

      const { data } = await complaintsApi.getAll(params);
      setComplaints(data.complaints || []);
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [statusTab, category, search]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = ({ module }) => {
      if (module === 'complaints') fetchComplaints();
    };
    socket.on('record:updated', onUpdate);
    return () => socket.off('record:updated', onUpdate);
  }, [socket, fetchComplaints]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('category', form.category);
      fd.append('priority', form.priority);
      fd.append('location', form.location);
      fd.append('description', form.description);
      if (form.attachment) fd.append('attachment', form.attachment);

      await complaintsApi.create(fd);
      setCreateOpen(false);
      setForm({
        title: '',
        category: 'Internet',
        priority: 'Medium',
        location: '',
        description: '',
        attachment: null,
      });
      fetchComplaints();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  const openManageModal = (comp) => {
    setSelectedComplaint(comp);
    setAdminStatus(comp.status);
    setAdminNotes(comp.adminNotes || '');
  };

  const handleAdminUpdate = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSubmitting(true);
    try {
      const { data } = await complaintsApi.updateStatus(selectedComplaint._id, {
        status: adminStatus,
        adminNotes,
      });
      setComplaints((prev) =>
        prev.map((c) => (c._id === selectedComplaint._id ? data.complaint : c))
      );
      setSelectedComplaint(data.complaint);
    } catch {
      // Ignore
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await complaintsApi.remove(id);
      setComplaints((prev) => prev.filter((c) => c._id !== id));
      if (selectedComplaint?._id === id) setSelectedComplaint(null);
    } catch {
      // Ignore
    }
  };

  const handleOpenChat = async (comp) => {
    const targetId = user.role === 'admin' ? comp.user?._id || comp.user : undefined;
    try {
      const { data } = await chatApi.createOrGetConversation({
        recipientId: targetId,
        contextType: 'complaint',
        contextId: comp._id,
        contextTitle: `Complaint: ${comp.title}`,
      });
      navigate(`/messages?c=${data.conversation._id}`);
    } catch {
      navigate('/messages');
    }
  };

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-[#191919]">
            {user.role === 'admin' ? 'Campus Complaints Queue' : 'My Campus Complaints'}
          </h2>
          <p className="text-sm text-[#878787]">
            {user.role === 'admin'
              ? 'Review, assign, and resolve campus infrastructure & lab issues.'
              : 'Report facility issues and track live resolution updates.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Submit Complaint
        </button>
      </div>

      {/* White Table Card matching Figma 107 Transactions */}
      <section className="gsap-comp bg-white rounded-xl border border-[#ECEEEF] overflow-hidden">
        <div className="p-5 border-b border-[#F3F3F3] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-5 overflow-x-auto">
            {['All', 'Submitted', 'In Progress', 'Resolved'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`text-xs font-semibold whitespace-nowrap pb-1.5 border-b-2 transition-colors cursor-pointer ${
                  statusTab === tab
                    ? 'border-[#299D91] text-[#299D91]'
                    : 'border-transparent text-[#878787] hover:text-[#191919]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter category"
              className="h-9 px-3 rounded-lg border border-[#ECEEEF] text-xs font-medium text-[#191919] bg-white focus:outline-none focus:border-[#299D91]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:flex-initial">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search complaints..."
                className="w-full sm:w-[210px] h-9 pl-3 pr-8 rounded-lg border border-[#ECEEEF] text-xs text-[#191919] focus:outline-none focus:border-[#299D91]"
              />
              <Search className="w-3.5 h-3.5 text-[#878787] absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-11 bg-[#F4F5F7] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-semibold text-[#191919]">No complaints match this filter</p>
            <p className="text-xs text-[#878787] mt-1">
              Submit a new campus issue using the button above to start tracking.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F3F3F3] text-[12px] font-semibold text-[#878787]">
                  <th className="py-3.5 px-5">Issue &amp; Location</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Priority</th>
                  {user.role === 'admin' && <th className="py-3.5 px-4">Reporter</th>}
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F3F3] text-[13px]">
                {complaints.map((c) => (
                  <tr key={c._id} className="hover:bg-[#FAFAFB] transition-colors">
                    <td className="py-3.5 px-5 max-w-[280px]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#191919] truncate">{c.title}</span>
                        {c.attachmentUrl && (
                          <Paperclip className="w-3.5 h-3.5 text-[#299D91] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#878787] truncate">{c.location}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#525256] whitespace-nowrap">{c.category}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge label={c.priority} />
                    </td>
                    {user.role === 'admin' && (
                      <td className="py-3.5 px-4 text-[#525256] whitespace-nowrap">
                        {c.user?.name || 'Member'}
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-[#878787] tabular-nums whitespace-nowrap">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge label={c.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openManageModal(c)}
                        className="px-3 py-1.5 rounded-md bg-[#E8F5F3] text-[#299D91] hover:bg-[#299D91] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {user.role === 'admin' ? 'Manage' : 'Details'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Submit Complaint Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Submit Campus Complaint"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#191919] mb-1">Issue Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Wi-Fi Disconnecting in Lab 2"
              className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm bg-white focus:outline-none focus:border-[#299D91]"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#191919] mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm bg-white focus:outline-none focus:border-[#299D91]"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#191919] mb-1">
              Lab / Floor / Location
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="e.g., Block A, Classroom 4"
              className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#191919] mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Provide details to help campus staff resolve the issue quickly..."
              className="w-full p-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#191919] mb-1">
              Attachment (optional Image or PDF)
            </label>
            <label className="flex items-center justify-center gap-2 h-11 px-3 rounded-lg border border-dashed border-[#D0D5DD] hover:border-[#299D91] text-xs font-medium text-[#525256] cursor-pointer">
              <Upload className="w-4 h-4 text-[#299D91]" />
              <span>{form.attachment ? form.attachment.name : 'Upload photo or PDF'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => setForm((f) => ({ ...f, attachment: e.target.files?.[0] || null }))}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </form>
      </Modal>

      {/* Complaint Detail / Admin Update Modal */}
      <Modal
        isOpen={Boolean(selectedComplaint)}
        onClose={() => setSelectedComplaint(null)}
        title={selectedComplaint?.title || 'Complaint Details'}
        maxWidth="max-w-xl"
      >
        {selectedComplaint && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={selectedComplaint.status} />
              <StatusBadge label={selectedComplaint.priority} />
              <span className="text-xs text-[#878787]">
                {selectedComplaint.category} · {selectedComplaint.location}
              </span>
            </div>

            <p className="text-sm text-[#525256] leading-relaxed">{selectedComplaint.description}</p>

            {getSafeMediaUrl(selectedComplaint.attachmentUrl) && (
              <div>
                {selectedComplaint.attachmentType === 'pdf' ? (
                  <a
                    href={getSafeMediaUrl(selectedComplaint.attachmentUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F4F5F7] text-xs font-semibold text-[#191919] hover:text-[#299D91]"
                  >
                    <FileText className="w-4 h-4 text-[#299D91]" />
                    Open PDF Attachment
                  </a>
                ) : (
                  <img
                    src={getSafeMediaUrl(selectedComplaint.attachmentUrl)}
                    alt={selectedComplaint.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[240px] object-cover rounded-lg border border-[#ECEEEF]"
                  />
                )}
              </div>
            )}

            {selectedComplaint.adminNotes && user.role !== 'admin' && (
              <div className="p-3.5 rounded-lg bg-[#E8F5F3]/60 text-xs text-[#191919]">
                <p className="font-semibold text-[#299D91] mb-1">Coordinator Remarks</p>
                <p>{selectedComplaint.adminNotes}</p>
              </div>
            )}

            {user.role === 'admin' && (
              <form onSubmit={handleAdminUpdate} className="pt-3 border-t border-[#F3F3F3] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#191919] mb-1">
                      Update Status
                    </label>
                    <select
                      value={adminStatus}
                      onChange={(e) => setAdminStatus(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm bg-white focus:outline-none focus:border-[#299D91]"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#191919] mb-1">
                    Coordinator Remarks
                  </label>
                  <textarea
                    rows={2}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Add status update details for the student/staff member..."
                    className="w-full p-2.5 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-4 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-xs font-semibold cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Status Update'}
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-[#F3F3F3] flex items-center justify-between gap-2">
              <span className="text-xs text-[#878787]">
                Submitted {formatDate(selectedComplaint.createdAt)}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenChat(selectedComplaint)}
                  className="h-8 px-3 rounded-lg border border-[#ECEEEF] hover:border-[#299D91] text-xs font-semibold text-[#191919] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  {user.role === 'admin' ? 'Message Reporter' : 'Message Coordinator'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(selectedComplaint._id)}
                  className="h-8 px-3 rounded-lg border border-[#FEE2E2] text-[#DC2626] hover:bg-[#FEE2E2]/50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
