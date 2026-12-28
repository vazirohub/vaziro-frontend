import React, { useEffect, useState } from 'react';
import type { User } from '../types';
import { getUserAvatarSrc } from '../utils/avatar';

/** Header/dashboard avatar: shows the actual profile picture when one is
 *  set, initials only as a fallback. */
export const UserAvatar: React.FC<{ user?: User | null; className?: string }> = ({ user, className = 'w-8 h-8 text-xs' }) => {
  const src = getUserAvatarSrc(user);
  const [broken, setBroken] = useState(false);
  useEffect(() => { setBroken(false); }, [src]);
  if (src && !broken) {
    return (
      <img
        src={src}
        alt={user ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Profile'}
        onError={() => setBroken(true)}
        className={`${className} rounded-full object-cover shadow-xs shrink-0`}
      />
    );
  }
  return (
    <div className={`${className} rounded-full bg-neutral-900 text-white flex items-center justify-center font-bold shadow-xs shrink-0`}>
      {user?.firstName ? user.firstName[0].toUpperCase() : 'U'}
    </div>
  );
};
