import {
  CheckCircle2,
  MapPin,
  MessageSquare,
  PackageSearch,
  Plus,
  Search,
  Sparkles,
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
import { chatApi, lostFoundApi } from '../services/api';
import { formatDate, getSafeMediaUrl } from '../utils/formatters';

const CATEGORIES = ['All', 'Electronics', 'ID Cards', 'Books', 'Accessories', 'Keys', 'Bags', 'Other'];

export default function LostFoundPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState(searchParams.get('q') || '');

  const [createOpen, setCreateOpen] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    type: 'lost',
    title: '',
    category: 'Electronics',
    location: '',
    description: '',
    customKeywords: '',
    image: null,
  });

  const containerRef = useGsapReveal('.gsap-lf', [loading, tab]);

  const fetchItems = useCallback(async () => {
    try {
      const params = {};
      if (tab === 'Lost') params.type = 'lost';
      if (tab === 'Found') params.type = 'found';
      if (tab === 'Matched') params.status = 'Matched';
      if (tab === 'My Posts') params.mine = 'true';
      if (category !== 'All') params.category = category;
      if (search.trim()) params.search = search.trim();

      const { data } = await lostFoundApi.getAll(params);
      setItems(data.items || []);
    } catch {
      // Ignore transient load error
    } finally {
      setLoading(false);
    }
  }, [tab, category, search]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = ({ module }) => {
      if (module === 'lost_found') fetchItems();
    };
    socket.on('record:updated', onUpdate);
    return () => socket.off('record:updated', onUpdate);
  }, [socket, fetchItems]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('type', form.type);
      fd.append('title', form.title);
      fd.append('category', form.category);
      fd.append('location', form.location);
      fd.append('description', form.description);
      fd.append('customKeywords', form.customKeywords);
      if (form.image) fd.append('image', form.image);

      await lostFoundApi.create(fd);
      setCreateOpen(false);
      setForm({
        type: 'lost',
        title: '',
        category: 'Electronics',
        location: '',
        description: '',
        customKeywords: '',
        image: null,
      });
      fetchItems();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const { data } = await lostFoundApi.updateStatus(id, status);
      setItems((prev) => prev.map((it) => (it._id === id ? data.item : it)));
      if (detailItem?._id === id) setDetailItem(data.item);
    } catch {
      // Handled silently
    }
  };

  const handleDelete = async (id) => {
    try {
      await lostFoundApi.remove(id);
      setItems((prev) => prev.filter((it) => it._id !== id));
      if (detailItem?._id === id) setDetailItem(null);
    } catch {
      // Handled silently
    }
  };

  const handleStartChat = async (item) => {
    const posterId = item.user?._id || item.user;
    if (!posterId || String(posterId) === String(user._id)) return;
    try {
      const { data } = await chatApi.createOrGetConversation({
        recipientId: posterId,
        contextType: 'lost_found',
        contextId: item._id,
        contextTitle: `${item.type === 'lost' ? 'Lost' : 'Found'}: ${item.title}`,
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
          <h2 className="text-[20px] font-bold text-[#191919]">Lost &amp; Found Registry</h2>
          <p className="text-sm text-[#878787]">
            Post lost or found campus belongings with automatic keyword matching.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Post Item
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl border border-[#ECEEEF] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-5 border-b lg:border-b-0 border-[#F3F3F3] overflow-x-auto pb-2 lg:pb-0">
          {['All', 'Lost', 'Found', 'Matched', 'My Posts'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`text-xs font-semibold whitespace-nowrap pb-1 border-b-2 transition-colors cursor-pointer ${
                tab === t
                  ? 'border-[#299D91] text-[#299D91]'
                  : 'border-transparent text-[#878787] hover:text-[#191919]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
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
              placeholder="Search items or locations..."
              className="w-full sm:w-[220px] h-9 pl-3 pr-8 rounded-lg border border-[#ECEEEF] text-xs text-[#191919] focus:outline-none focus:border-[#299D91]"
            />
            <Search className="w-3.5 h-3.5 text-[#878787] absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* Cards Grid (Figma 105 Balances style) */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-[260px] bg-white rounded-xl border border-[#ECEEEF] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {items.map((item) => {
            const safeImg = getSafeMediaUrl(item.imageUrl);
            const isOwner = String(item.user?._id || item.user) === String(user._id);
            const canModify = isOwner || user.role === 'admin';
            const hasMatches = Array.isArray(item.matchedItemIds) && item.matchedItemIds.length > 0;

            return (
              <article
                key={item._id}
                className="gsap-lf bg-white rounded-xl border border-[#ECEEEF] p-5 flex flex-col justify-between hover:border-[#299D91]/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F3F3F3]">
                    <div className="flex items-center gap-2">
                      <StatusBadge label={item.type} />
                      <span className="text-xs font-medium text-[#878787]">{item.category}</span>
                    </div>
                    <StatusBadge label={item.status} />
                  </div>

                  <div className="mt-3.5 flex gap-3.5">
                    {safeImg ? (
                      <img
                        src={safeImg}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 rounded-lg object-cover border border-[#ECEEEF] shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-[#F4F5F7] text-[#878787] flex flex-col items-center justify-center shrink-0">
                        <PackageSearch className="w-6 h-6" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-bold text-[#191919] truncate">{item.title}</h3>
                      <p className="text-xs text-[#525256] mt-1 line-clamp-2">{item.description}</p>
                      <div className="flex items-center gap-1 text-[11px] text-[#878787] mt-2">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </div>
                    </div>
                  </div>

                  {hasMatches && (
                    <div className="mt-3 px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#0057A8] text-xs font-medium flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.matchedItemIds.length} potential keyword match(es)</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#F3F3F3] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#878787] truncate">
                    {item.user?.name || 'Member'} · <span className="tabular-nums">{formatDate(item.createdAt)}</span>
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isOwner && (
                      <button
                        type="button"
                        onClick={() => handleStartChat(item)}
                        title="Message poster"
                        className="h-8 px-2.5 rounded-md border border-[#ECEEEF] hover:border-[#299D91] text-[#191919] hover:text-[#299D91] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Chat
                      </button>
                    )}
                    {canModify && item.status !== 'Found' && item.status !== 'Returned' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(item._id, item.type === 'lost' ? 'Found' : 'Returned')}
                        className="h-8 px-2.5 rounded-md bg-[#E8F5F3] text-[#299D91] hover:bg-[#299D91] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Mark {item.type === 'lost' ? 'Found' : 'Returned'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDetailItem(item)}
                      className="h-8 px-3 rounded-md bg-[#299D91] hover:bg-[#22847A] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {/* Add New Slot matching Figma 105 */}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="min-h-[220px] rounded-xl border border-dashed border-[#D0D5DD] bg-white/60 hover:bg-white hover:border-[#299D91] flex flex-col items-center justify-center gap-2 p-6 text-center transition-all cursor-pointer"
          >
            <span className="px-4 py-2 rounded-lg bg-[#299D91] text-white text-xs font-semibold">
              Post Lost / Found Item
            </span>
            <span className="text-xs text-[#878787]">
              Report a missing item or log something found on campus
            </span>
          </button>
        </div>
      )}

      {/* Post Item Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Post Lost or Found Item"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#DC2626] text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {['lost', 'found'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: t }))}
                className={`h-10 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  form.type === t
                    ? 'bg-[#299D91] text-white border-[#299D91]'
                    : 'bg-white text-[#525256] border-[#D0D5DD]'
                }`}
              >
                {t === 'lost' ? 'I Lost Something' : 'I Found Something'}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#191919] mb-1">Item Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Dell Laptop Charger / Student ID Card"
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
              <label className="block text-xs font-semibold text-[#191919] mb-1">Campus Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g., Lab 3, 2nd Floor"
                className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#191919] mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe distinguishing marks, brand, color, or time lost/found..."
              className="w-full p-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#191919] mb-1">
              Matching Keywords (optional)
            </label>
            <input
              type="text"
              value={form.customKeywords}
              onChange={(e) => setForm((f) => ({ ...f, customKeywords: e.target.value }))}
              placeholder="e.g., dell, type-c, silver, sticker"
              className="w-full h-10 px-3 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:border-[#299D91]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#191919] mb-1">
              Photo (optional, JPG/PNG/WEBP)
            </label>
            <label className="flex items-center justify-center gap-2 h-11 px-3 rounded-lg border border-dashed border-[#D0D5DD] hover:border-[#299D91] text-xs font-medium text-[#525256] cursor-pointer">
              <Upload className="w-4 h-4 text-[#299D91]" />
              <span>{form.image ? form.image.name : 'Choose an image file'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => setForm((f) => ({ ...f, image: e.target.files?.[0] || null }))}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Publishing...' : 'Publish Item'}
          </button>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.title || 'Item Details'}
        maxWidth="max-w-xl"
      >
        {detailItem && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge label={detailItem.type} />
              <StatusBadge label={detailItem.status} />
              <span className="text-xs text-[#878787]">
                {detailItem.category} · {detailItem.location}
              </span>
            </div>

            {getSafeMediaUrl(detailItem.imageUrl) && (
              <img
                src={getSafeMediaUrl(detailItem.imageUrl)}
                alt={detailItem.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[260px] object-cover rounded-lg border border-[#ECEEEF]"
              />
            )}

            <p className="text-sm text-[#525256] leading-relaxed">{detailItem.description}</p>

            {Array.isArray(detailItem.keywords) && detailItem.keywords.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[#191919] mb-1">Indexed Keywords</p>
                <p className="text-xs text-[#878787]">{detailItem.keywords.join(' · ')}</p>
              </div>
            )}

            {Array.isArray(detailItem.matchedItemIds) && detailItem.matchedItemIds.length > 0 && (
              <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] space-y-2">
                <p className="text-xs font-semibold text-[#0057A8] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Automatic Keyword Matches
                </p>
                {detailItem.matchedItemIds.map((m) => (
                  <div
                    key={m._id || m}
                    className="p-2.5 rounded-md bg-white flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#191919]">{m.title || 'Matched Item'}</p>
                      <p className="text-[#878787]">
                        {m.type === 'lost' ? 'Lost' : 'Found'} · {m.location || 'Main Campus'}
                      </p>
                    </div>
                    <StatusBadge label={m.status || 'Matched'} />
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-[#F3F3F3] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#878787]">
                Posted by {detailItem.user?.name || 'Member'} on {formatDate(detailItem.createdAt)}
              </span>

              <div className="flex items-center gap-2">
                {String(detailItem.user?._id || detailItem.user) !== String(user._id) && (
                  <button
                    type="button"
                    onClick={() => handleStartChat(detailItem)}
                    className="h-9 px-3 rounded-lg border border-[#ECEEEF] hover:border-[#299D91] text-xs font-semibold text-[#191919] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message Poster
                  </button>
                )}

                {(String(detailItem.user?._id || detailItem.user) === String(user._id) ||
                  user.role === 'admin') && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(
                          detailItem._id,
                          detailItem.status === 'Found' || detailItem.status === 'Returned'
                            ? 'Pending'
                            : detailItem.type === 'lost'
                              ? 'Found'
                              : 'Returned'
                        )
                      }
                      className="h-9 px-3 rounded-lg bg-[#299D91] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {detailItem.status === 'Found' || detailItem.status === 'Returned'
                        ? 'Reopen as Pending'
                        : `Mark ${detailItem.type === 'lost' ? 'Found' : 'Returned'}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(detailItem._id)}
                      className="h-9 px-3 rounded-lg border border-[#FEE2E2] text-[#DC2626] hover:bg-[#FEE2E2]/50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
