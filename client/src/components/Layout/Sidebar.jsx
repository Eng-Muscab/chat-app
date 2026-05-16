import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNowStrict } from 'date-fns';
import { useChatStore } from '../../context/chatStore';
import { useAuthStore } from '../../context/authStore';
import CreateRoomModal from '../Chat/CreateRoomModal';
import AddFriendModal from './AddFriendModal';

const EMOJIS_BY_NAME = {
  General: '💬',
  'Tech Talk': '💻',
  Random: '🎲',
};

function getInitials(name = '') {
  return name.slice(0, 2).toUpperCase();
}

function Avatar({ user, size = 'md' }) {
  const sz = size === 'sm' ? 'w-9 h-9 text-xs' : 'w-10 h-10 text-sm';
  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.username}
        className={`${sz} rounded-full object-cover`}
      />
    );
  }
  const colors = [
    'bg-brand-600',
    'bg-purple-600',
    'bg-blue-600',
    'bg-orange-600',
    'bg-pink-600',
  ];
  const color = colors[(user?.username?.charCodeAt(0) || 0) % colors.length];
  return (
    <div
      className={`${sz} ${color} rounded-full flex items-center justify-center font-medium text-white flex-shrink-0`}
    >
      {getInitials(user?.username)}
    </div>
  );
}

export default function Sidebar() {
  const { rooms, activeRoom, setActiveRoom, openDirectChat, messages } = useChatStore();
  const { user, logout, friends } = useAuthStore();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [tab, setTab] = useState('chats'); // chats | contacts
  const [search, setSearch] = useState('');

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = rooms || [];
    if (!q) return base;
    return base.filter((r) => (r.name || '').toLowerCase().includes(q));
  }, [rooms, search]);

  const chatRoomsSorted = useMemo(() => {
    const list = [...(filteredRooms || [])];
    list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    return list;
  }, [filteredRooms]);

  const filteredFriends = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = friends || [];
    if (!q) return base;
    return base.filter(
      (f) =>
        (f.username || '').toLowerCase().includes(q) ||
        (f.phone || '').toLowerCase().includes(q)
    );
  }, [friends, search]);

  const directRoomForFriend = useMemo(() => {
    const map = new Map();
    (rooms || []).forEach((r) => {
      if (r.type !== 'direct') return;
      const other = (r.members || []).find(
        (m) => String(m?._id) !== String(user?._id)
      );
      if (other?._id) map.set(String(other._id), r);
    });
    return map;
  }, [rooms, user?._id]);

  const unreadByRoomId = useMemo(() => {
    const map = new Map();
    const meId = user?._id;
    if (!meId) return map;
    Object.entries(messages || {}).forEach(([roomId, list]) => {
      const count = (list || []).filter((m) => {
        if (String(m?.sender?._id) === String(meId)) return false;
        const readBy = m?.readBy || [];
        return !readBy.includes(meId);
      }).length;
      if (count) map.set(roomId, count);
    });
    return map;
  }, [messages, user?._id]);

  return (
    <aside className="w-80 bg-gray-950 border-r border-gray-800/60 flex flex-col h-full">
      <div className="p-4 border-b border-gray-800/60">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-500/15 rounded-xl border border-brand-500/20 flex items-center justify-center">
              <svg
                className="w-4 h-4 text-brand-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-white">ChatFlow</p>
              <p className="text-[11px] text-gray-500">
                {tab === 'chats' ? 'Chats' : 'Contacts'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowAddFriend(true)}
              className="btn-ghost p-1.5 rounded-lg"
              title="Add friend"
              type="button"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3M15 11a4 4 0 10-8 0 4 4 0 008 0zM3 20a6 6 0 0112 0" />
              </svg>
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="btn-ghost p-1.5 rounded-lg"
              title="New group"
              type="button"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 p-1 bg-gray-900 border border-gray-800 rounded-xl mb-3">
          <button
            className={`flex-1 text-xs py-2 rounded-lg transition-colors ${
              tab === 'chats'
                ? 'bg-gray-800 text-white'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            onClick={() => setTab('chats')}
            type="button"
          >
            Chats
          </button>
          <button
            className={`flex-1 text-xs py-2 rounded-lg transition-colors ${
              tab === 'contacts'
                ? 'bg-gray-800 text-white'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            onClick={() => setTab('contacts')}
            type="button"
          >
            Contacts
          </button>
        </div>

        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder={tab === 'chats' ? 'Search chats...' : 'Search contacts...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-8 py-2 text-xs"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {tab === 'chats' ? (
          <>
            <p className="text-xs text-gray-600 font-medium px-3 py-2 uppercase tracking-wider">Chats</p>
            {chatRoomsSorted.map((room) => {
              const isActive = activeRoom?._id === room._id;
              const isDirect = room.type === 'direct';
              const other = isDirect
                ? (room.members || []).find((m) => String(m?._id) !== String(user?._id))
                : null;

              const title = isDirect ? other?.username || 'Direct chat' : room.name;
              const sub =
                room.lastMessage?.content ||
                (isDirect ? (other?.isOnline ? 'Online' : 'Offline') : `${room.members?.length || 0} members`);
              const time = room.lastMessage?.createdAt
                ? formatDistanceToNowStrict(new Date(room.lastMessage.createdAt), { addSuffix: true })
                : '';

              return (
                <button
                  key={room._id}
                  onClick={() => setActiveRoom(room)}
                  className={`w-full text-left px-3 py-2.5 rounded-2xl transition-colors ${
                    isActive ? 'bg-gray-800/80' : 'hover:bg-gray-900/50'
                  }`}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative flex-shrink-0">
                      {isDirect ? (
                        <Avatar user={other} size="sm" />
                      ) : room.avatar ? (
                        <img src={room.avatar} alt={room.name} className="w-9 h-9 rounded-2xl object-cover" />
                      ) : (
                        <div className="w-9 h-9 bg-gray-800 rounded-2xl flex items-center justify-center text-lg">
                          {EMOJIS_BY_NAME[room.name] || '🏠'}
                        </div>
                      )}
                      {isDirect && (
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-gray-950 ${
                            other?.isOnline ? 'bg-brand-400' : 'bg-gray-700'
                          }`}
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-medium truncate text-gray-100">{title}</p>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {unreadByRoomId.get(room._id) ? (
                            <span className="min-w-5 h-5 px-1.5 rounded-full bg-brand-500 text-white text-[11px] flex items-center justify-center">
                              {unreadByRoomId.get(room._id)}
                            </span>
                          ) : null}
                          <p className="text-[11px] text-gray-500">{time}</p>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 truncate">{sub}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </>
        ) : (
          <>
            <p className="text-xs text-gray-600 font-medium px-3 py-2 uppercase tracking-wider">Contacts</p>
            {filteredFriends.map((f) => {
              const directRoom = directRoomForFriend.get(String(f._id));
              const preview = directRoom?.lastMessage?.content || f.phone;
              return (
                <button
                  key={f._id}
                  onClick={() => openDirectChat(f._id)}
                  className="w-full text-left px-3 py-2.5 rounded-2xl hover:bg-gray-900/50 transition-colors"
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative flex-shrink-0">
                      <Avatar user={f} size="sm" />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-gray-950 ${
                          f.isOnline ? 'bg-brand-400' : 'bg-gray-700'
                        }`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-100 truncate">{f.username}</p>
                      <p className="text-xs text-gray-500 truncate">{preview}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </>
        )}
      </div>

      <div className="p-3 border-t border-gray-800/60">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar user={user} size="sm" />
            <span className="absolute -bottom-0.5 -right-0.5 online-dot" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-200 truncate">{user?.username}</p>
            <p className="text-xs text-gray-500 truncate">{user?.phone}</p>
          </div>
          <button
            onClick={() => navigate('/profile')}
            className="btn-ghost p-1.5 text-gray-500 hover:text-gray-200"
            title="Profile"
            type="button"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
            </svg>
          </button>
          <button
            onClick={logout}
            className="btn-ghost p-1.5 text-gray-500 hover:text-red-400"
            title="Logout"
            type="button"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>

      {showCreate && <CreateRoomModal onClose={() => setShowCreate(false)} />}
      {showAddFriend && <AddFriendModal onClose={() => setShowAddFriend(false)} />}
    </aside>
  );
}
