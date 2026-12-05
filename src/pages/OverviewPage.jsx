import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Droplets,
  FileWarning,
  HandHeart,
  Monitor,
  PackageSearch,
  Sparkles,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useGsapReveal } from '../hooks/useGsapReveal';
import { dashboardApi } from '../services/api';
import { formatDate } from '../utils/formatters';

const CATEGORY_ICONS = {
  Internet: Wifi,
  Electricity: Zap,
  Water: Droplets,
  Maintenance: Wrench,
  'Lab Equipment': Monitor,
  Cleanliness: Sparkles,
};

export default function OverviewPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);
  const [activityTab, setActivityTab] = useState('All');
  const [hoveredDay, setHoveredDay] = useState(null);

  const containerRef = useGsapReveal('.gsap-card', [loading]);

  const fetchOverview = useCallback(async () => {
    try {
      const res = await dashboardApi.getOverview();
      setData(res.data);
    } catch {
      // Keep previous data on transient failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (!socket) return;
    const handleUpdate = () => fetchOverview();
    socket.on('record:updated', handleUpdate);
    return () => socket.off('record:updated', handleUpdate);
  }, [socket, fetchOverview]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-[235px] bg-white rounded-xl border border-[#ECEEEF] animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-[420px] bg-white rounded-xl border border-[#ECEEEF] animate-pulse" />
          <div className="lg:col-span-7 h-[420px] bg-white rounded-xl border border-[#ECEEEF] animate-pulse" />
        </div>
      </div>
    );
  }

  const summary = data?.summary || {};
  const weeklyStats = data?.weeklyStats || [];
  const categoryBreakdown = data?.categoryBreakdown || [];
  const upcomingEvents = data?.upcomingEvents || [];
  const recentActivity = data?.recentActivity || [];

  const slides = [
    {
      label: 'Campus Complaints',
      count: summary.totalComplaints || 0,
      sub: `${summary.inProgressComplaints || 0} in progress · ${summary.resolvedComplaints || 0} resolved`,
      badge: user?.role === 'admin' ? 'All Campus Tickets' : 'Your Tickets',
      link: '/complaints',
    },
    {
      label: 'Lost & Found Hub',
      count: summary.totalLostFound || 0,
      sub: `${summary.matchedItems || 0} keyword matches · ${summary.resolvedItems || 0} returned`,
      badge: 'Live Item Registry',
      link: '/lost-found',
    },
    {
      label: 'Campus Volunteers',
      count: summary.totalVolunteers || 0,
      sub: `${summary.approvedVolunteers || 0} approved coordinators`,
      badge: 'Event Staffing',
      link: '/volunteers',
    },
  ];

  const activeSlide = slides[slideIndex] || slides[0];

  const resolutionRate = summary.resolutionRate || 0;
  const arcRadius = 46;
  const arcCircumference = Math.PI * arcRadius;
  const arcOffset = arcCircumference - (resolutionRate / 100) * arcCircumference;

  const filteredActivity =
    activityTab === 'All'
      ? recentActivity
      : recentActivity.filter((item) => item.module === activityTab);

  const maxChartVal = Math.max(
    4,
    ...weeklyStats.map((d) => Math.max(d.activeCases || 0, d.resolvedOrVolunteer || 0))
  );

  return (
    <div ref={containerRef} className="space-y-6">
      {/* Top 3-Column Bento Row (Figma 104) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Campus Activity Summary (Total Balance style) */}
        <section className="gsap-card bg-white rounded-xl border border-[#ECEEEF] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[15px] font-medium text-[#878787]">Campus Activity</h2>
              <Link
                to={activeSlide.link}
                className="text-xs font-medium text-[#878787] hover:text-[#299D91] transition-colors"
              >
                Open Module
              </Link>
            </div>
            <div className="flex items-baseline justify-between mb-4">
              <span className="text-[28px] font-bold text-[#191919] tabular-nums">
                {(summary.totalComplaints || 0) + (summary.totalLostFound || 0) + (summary.totalVolunteers || 0)}
              </span>
              <span className="text-xs font-medium text-[#525256]">Total Records</span>
            </div>

            <div className="rounded-lg bg-[#299D91] text-white p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-white/80 font-medium">{activeSlide.badge}</p>
                <p className="text-base font-bold mt-0.5 truncate">{activeSlide.label}</p>
                <p className="text-[11px] text-white/85 mt-1 truncate">{activeSlide.sub}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-2xl font-bold tabular-nums block">{activeSlide.count}</span>
                <button
                  type="button"
                  onClick={() => navigate(activeSlide.link)}
                  className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-semibold bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded cursor-pointer transition-colors"
                >
                  View <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between mt-4 pt-2">
            <button
              type="button"
              onClick={() => setSlideIndex((i) => (i - 1 + slides.length) % slides.length)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#878787] hover:text-[#191919] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.label}
                  type="button"
                  aria-label={`Show ${s.label}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`w-2 h-2 rounded-full transition-colors cursor-pointer ${
                    idx === slideIndex ? 'bg-[#299D91]' : 'bg-[#D1D5DB]'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSlideIndex((i) => (i + 1) % slides.length)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#191919] hover:text-[#299D91] cursor-pointer"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Card 2: Resolution Rate Gauge (Goals style) */}
        <section className="gsap-card bg-white rounded-xl border border-[#ECEEEF] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[15px] font-medium text-[#878787]">Resolution Progress</h2>
            <span className="text-xs font-medium text-[#525256]">Live Campus Target</span>
          </div>

          <div className="flex items-center justify-between gap-4 my-2">
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[#878787]">Resolved &amp; Returned</p>
                <p className="text-lg font-bold text-[#191919] tabular-nums">
                  {summary.totalCompleted || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#878787]">Tracked Cases</p>
                <p className="text-lg font-bold text-[#191919] tabular-nums">
                  {summary.totalTrackable || 0}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <svg width="136" height="82" viewBox="0 0 136 82" aria-label={`Resolution rate ${resolutionRate}%`}>
                <path
                  d="M 22 70 A 46 46 0 0 1 114 70"
                  fill="none"
                  stroke="#E8E8E8"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M 22 70 A 46 46 0 0 1 114 70"
                  fill="none"
                  stroke="#299D91"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={arcCircumference}
                  strokeDashoffset={arcOffset}
                  className="transition-all duration-700"
                />
                <text
                  x="68"
                  y="63"
                  textAnchor="middle"
                  className="fill-[#191919] text-[18px] font-bold tabular-nums"
                >
                  {resolutionRate}%
                </text>
              </svg>
              <span className="text-[11px] text-[#878787] -mt-1">Completion vs Total</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-3 border-t border-[#F3F3F3]">
            <button
              type="button"
              onClick={() => navigate('/complaints')}
              className="flex-1 h-9 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Submit Complaint
            </button>
            <button
              type="button"
              onClick={() => navigate('/lost-found')}
              className="flex-1 h-9 rounded-lg border border-[#ECEEEF] hover:border-[#299D91] text-[#191919] text-xs font-semibold transition-colors cursor-pointer"
            >
              Post Lost/Found
            </button>
          </div>
        </section>

        {/* Card 3: Upcoming Campus Events (Upcoming Bill style) */}
        <section className="gsap-card bg-white rounded-xl border border-[#ECEEEF] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-medium text-[#878787]">Upcoming Events</h2>
              <Link
                to="/volunteers"
                className="text-xs font-medium text-[#878787] hover:text-[#299D91] inline-flex items-center gap-0.5"
              >
                View All <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-[#F3F3F3] max-h-[220px] overflow-y-auto pr-1">
              {upcomingEvents.map((evt) => (
                <div key={evt.id || evt.title} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-[#F4F5F7] flex flex-col items-center justify-center shrink-0">
                      <span className="text-[10px] font-medium text-[#878787] uppercase">{evt.month}</span>
                      <span className="text-sm font-bold text-[#191919] leading-none tabular-nums">{evt.day}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#191919] truncate">{evt.title}</p>
                      <p className="text-[11px] text-[#878787] truncate">{evt.subtitle}</p>
                    </div>
                  </div>
                  {user?.role !== 'admin' ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/volunteers?event=${encodeURIComponent(evt.title)}`)}
                      className="px-2.5 py-1 rounded-md border border-[#ECEEEF] hover:border-[#299D91] hover:text-[#299D91] text-xs font-semibold text-[#191919] shrink-0 transition-colors cursor-pointer"
                    >
                      Join
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#878787] shrink-0 tabular-nums">
                      {evt.slotsNeeded || 20} slots
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom 2-Column Asymmetric Split (Figma 104) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Recent Activity Feed (Recent Transaction style) */}
        <section className="gsap-card lg:col-span-5 bg-white rounded-xl border border-[#ECEEEF] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-medium text-[#878787]">Recent Activity</h2>
            <span className="text-xs text-[#878787] tabular-nums">{filteredActivity.length} entries</span>
          </div>

          <div className="flex items-center gap-4 border-b border-[#F3F3F3] mb-3 overflow-x-auto">
            {['All', 'Lost & Found', 'Complaint', 'Volunteer'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActivityTab(tab)}
                className={`pb-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  activityTab === tab
                    ? 'border-[#299D91] text-[#299D91]'
                    : 'border-transparent text-[#878787] hover:text-[#191919]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {filteredActivity.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-semibold text-[#191919]">No campus activity yet</p>
              <p className="text-xs text-[#878787] mt-1 max-w-xs">
                Post a lost or found item, submit a campus complaint, or sign up for a volunteer event to see live updates here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F3F3F3] flex-1">
              {filteredActivity.slice(0, 6).map((row) => {
                const Icon =
                  row.module === 'Lost & Found'
                    ? PackageSearch
                    : row.module === 'Complaint'
                      ? FileWarning
                      : HandHeart;
                return (
                  <button
                    key={`${row.module}-${row.id}`}
                    type="button"
                    onClick={() => navigate(row.link)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F9FAFB] px-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F4F5F7] text-[#525256] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#191919] truncate">{row.title}</p>
                        <p className="text-[11px] text-[#878787] truncate">{row.subtitle}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex flex-col items-end gap-1">
                      <StatusBadge label={row.status} />
                      <span className="text-[10px] text-[#878787] tabular-nums">
                        {formatDate(row.createdAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Weekly Statistics + Category Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          {/* Weekly Bar Chart (Statistics style) */}
          <section className="gsap-card bg-white rounded-xl border border-[#ECEEEF] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[15px] font-medium text-[#878787]">Weekly Activity</h2>
                <p className="text-xs text-[#878787] mt-0.5">
                  {hoveredDay
                    ? `${hoveredDay.label} (${hoveredDay.date}): ${hoveredDay.activeCases} new reports · ${hoveredDay.resolvedOrVolunteer} resolved/volunteers`
                    : 'Last 7 days campus submissions & resolutions'}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#525256]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#299D91]" /> New Reports
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#E2E5E9]" /> Resolved &amp; Volunteers
                </span>
              </div>
            </div>

            <div className="h-[180px] flex items-end justify-between gap-3 pt-4 px-2">
              {weeklyStats.map((day) => {
                const h1 = Math.max(8, Math.round(((day.activeCases || 0) / maxChartVal) * 130));
                const h2 = Math.max(8, Math.round(((day.resolvedOrVolunteer || 0) / maxChartVal) * 130));
                return (
                  <div
                    key={day.date}
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="flex-1 flex flex-col items-center gap-2 group cursor-pointer"
                  >
                    <div className="flex items-end gap-1.5 h-[135px]">
                      <div
                        style={{ height: `${h1}px` }}
                        className="w-3 sm:w-4 rounded-t-[4px] bg-[#299D91] group-hover:bg-[#22847A] transition-all"
                        title={`New Reports: ${day.activeCases}`}
                      />
                      <div
                        style={{ height: `${h2}px` }}
                        className="w-3 sm:w-4 rounded-t-[4px] bg-[#E2E5E9] group-hover:bg-[#CFD4DA] transition-all"
                        title={`Resolved / Volunteers: ${day.resolvedOrVolunteer}`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#878787] group-hover:text-[#191919]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3x2 Category Breakdown Grid (Expenses Breakdown style) */}
          <section className="gsap-card bg-white rounded-xl border border-[#ECEEEF] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-medium text-[#878787]">Complaints Breakdown</h2>
              <Link
                to="/complaints"
                className="text-xs font-medium text-[#299D91] hover:text-[#22847A]"
              >
                Manage All
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {categoryBreakdown.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.category] || Wrench;
                return (
                  <button
                    key={cat.category}
                    type="button"
                    onClick={() => navigate(`/complaints?category=${encodeURIComponent(cat.category)}`)}
                    className="p-3.5 rounded-lg border border-[#F3F3F3] hover:border-[#299D91]/40 bg-[#FAFAFB] hover:bg-white flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F4F5F7] text-[#525256] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#878787] truncate">{cat.category}</p>
                        <p className="text-[16px] font-bold text-[#191919] tabular-nums">
                          {cat.total}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#525256] tabular-nums shrink-0">
                      {cat.open} open
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
