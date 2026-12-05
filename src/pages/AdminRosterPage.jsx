import { MessageSquare, Search } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useGsapReveal } from '../hooks/useGsapReveal';
import { authApi, chatApi } from '../services/api';
import { formatDate } from '../utils/formatters';

export default function AdminRosterPage() {
  const { user } = useAuth();
  const { onlineUserIds } = useSocket();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const containerRef = useGsapReveal('.gsap-roster', [loading]);
  const onlineSet = new Set(onlineUserIds);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await authApi.listUsers();
        setUsers(data.users || []);
      } catch {
        // Handled by ProtectedRoute
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.department?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleMessageUser = async (targetUser) => {
    try {
      const { data } = await chatApi.createOrGetConversation({
        recipientId: targetUser._id,
        contextType: 'general',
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
          <h2 className="text-[20px] font-bold text-[#191919]">Campus Member Roster</h2>
          <p className="text-sm text-[#878787]">
            Administrator directory of registered students, staff, and coordinators.
          </p>
        </div>
      </div>

      <section className="gsap-roster bg-white rounded-xl border border-[#ECEEEF] overflow-hidden">
        <div className="p-5 border-b border-[#F3F3F3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            {['all', 'student', 'staff', 'admin'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`text-xs font-semibold capitalize pb-1.5 border-b-2 transition-colors cursor-pointer ${
                  roleFilter === r
                    ? 'border-[#299D91] text-[#299D91]'
                    : 'border-transparent text-[#878787] hover:text-[#191919]'
                }`}
              >
                {r === 'all' ? 'All Members' : `${r}s`}
              </button>
            ))}
          </div>

          <div className="relative">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or dept..."
              className="w-full sm:w-[230px] h-9 pl-3 pr-8 rounded-lg border border-[#ECEEEF] text-xs text-[#191919] focus:outline-none focus:border-[#299D91]"
            />
            <Search className="w-3.5 h-3.5 text-[#878787] absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 bg-[#F4F5F7] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F3F3F3] text-[12px] font-semibold text-[#878787]">
                  <th className="py-3.5 px-5">Member</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F3F3] text-[13px]">
                {filtered.map((m) => {
                  const isOnline = onlineSet.has(String(m._id));
                  return (
                    <tr key={m._id} className="hover:bg-[#FAFAFB]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <UserAvatar user={m} size="sm" showOnline isOnline={isOnline} />
                          <div>
                            <p className="font-semibold text-[#191919]">{m.name}</p>
                            <p className="text-xs text-[#878787]">{m.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 capitalize font-medium text-[#525256]">{m.role}</td>
                      <td className="py-3.5 px-4 text-[#525256]">{m.department || '—'}</td>
                      <td className="py-3.5 px-4 text-[#878787] tabular-nums">
                        {formatDate(m.createdAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {String(m._id) !== String(user._id) && (
                          <button
                            type="button"
                            onClick={() => handleMessageUser(m)}
                            className="px-3 py-1.5 rounded-md bg-[#E8F5F3] text-[#299D91] hover:bg-[#299D91] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Message
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
