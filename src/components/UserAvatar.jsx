import React, { useState } from 'react';
import { getInitials, getSafeMediaUrl } from '../utils/formatters';

export default function UserAvatar({ user, size = 'md', showOnline = false, isOnline = false }) {
  const [imgError, setImgError] = useState(false);
  const url = getSafeMediaUrl(user?.avatarUrl);

  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-12 h-12 text-base'
        : size === 'xl'
          ? 'w-20 h-20 text-xl'
          : 'w-9 h-9 text-xs';

  return (
    <div className="relative inline-flex shrink-0">
      {url && !imgError ? (
        <img
          src={url}
          alt={user?.name || 'User avatar'}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${dims} rounded-full object-cover border border-[#E8E8E8]`}
        />
      ) : (
        <div
          className={`${dims} rounded-full bg-[#299D91]/15 text-[#299D91] font-semibold flex items-center justify-center border border-[#299D91]/20`}
        >
          {getInitials(user?.name)}
        </div>
      )}
      {showOnline && (
        <span
          title={isOnline ? 'Online' : 'Offline'}
          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
            isOnline ? 'bg-[#16A34A]' : 'bg-[#9CA3AF]'
          }`}
        />
      )}
    </div>
  );
}
