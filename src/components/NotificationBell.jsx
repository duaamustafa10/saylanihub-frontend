import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { formatRelativeTime } from '../utils/formatters';

export default function NotificationBell() {
  const {
    notifications,
    unreadNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  } = useSocket();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenItem = async (notif) => {
    if (!notif.isRead) {
      await markNotificationRead(notif._id);
    }
    setOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative w-10 h-10 rounded-lg bg-white border border-[#ECEEEF] flex items-center justify-center text-[#525256] hover:text-[#191919] hover:border-[#D4D6D9] transition-colors cursor-pointer"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadNotifications > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#299D91] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
            {unreadNotifications > 9 ? '9+' : unreadNotifications}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[380px] bg-white rounded-xl border border-[#ECEEEF] shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#F3F3F3]">
            <span className="text-sm font-semibold text-[#191919]">
              Notifications {unreadNotifications > 0 ? `(${unreadNotifications})` : ''}
            </span>
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#299D91] hover:text-[#22847A] cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto divide-y divide-[#F3F3F3]">
            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <p className="text-sm font-medium text-[#191919]">All caught up</p>
                <p className="text-xs text-[#878787] mt-1">
                  Status updates, item matches, and messages will appear here in real time.
                </p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif._id}
                  className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                    notif.isRead ? 'bg-white' : 'bg-[#E8F5F3]/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenItem(notif)}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[#191919] line-clamp-1">
                        {notif.title}
                      </span>
                      <span className="text-[11px] text-[#878787] whitespace-nowrap shrink-0 tabular-nums">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#525256] mt-0.5 line-clamp-2">{notif.message}</p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                    {!notif.isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(notif._id)}
                        title="Mark as read"
                        className="p-1 rounded text-[#299D91] hover:bg-[#E8F5F3] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteNotification(notif._id)}
                      title="Delete notification"
                      className="p-1 rounded text-[#878787] hover:text-[#DC2626] hover:bg-[#FEE2E2]/50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
