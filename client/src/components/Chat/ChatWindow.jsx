import { useEffect, useMemo, useRef } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { useChatStore } from '../../context/chatStore';
import { useAuthStore } from '../../context/authStore';
import { useCallStore } from '../../context/callStore';
import Message from './Message';
import MessageInput from './MessageInput';
import CallModal from './CallModal';

function TypingIndicator({ users }) {
  if (!users?.length) return null;
  const names = users.map((u) => u.username).join(', ');
  return (
    <div className="flex items-center gap-2 px-5 py-1 text-xs text-gray-400">
      <div className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 bg-brand-400 rounded-full animate-bounce-dot"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
      <span>
        <strong>{names}</strong> {users.length === 1 ? 'is' : 'are'} typing...
      </span>
    </div>
  );
}

function HeaderAvatar({ room, directPeer }) {
  if (room.type === 'direct') {
    return (
      <div className="relative w-10 h-10 rounded-2xl overflow-hidden bg-gray-800 flex items-center justify-center">
        {directPeer?.avatar ? (
          <img
            src={directPeer.avatar}
            alt={directPeer.username}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-sm font-semibold text-gray-200">
            {(directPeer?.username || 'D').slice(0, 2).toUpperCase()}
          </span>
        )}
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-gray-950 ${
            directPeer?.isOnline ? 'bg-brand-400' : 'bg-gray-700'
          }`}
        />
      </div>
    );
  }

  if (room.avatar) {
    return (
      <img
        src={room.avatar}
        alt={room.name}
        className="w-10 h-10 rounded-2xl object-cover"
      />
    );
  }

  return (
    <div className="w-10 h-10 bg-gray-800 rounded-2xl flex items-center justify-center text-lg">
      💬
    </div>
  );
}

export default function ChatWindow() {
  const { activeRoom, messages, isLoading, typingUsers } = useChatStore();
  const { user } = useAuthStore();
  const { status, startCall } = useCallStore();
  const bottomRef = useRef(null);

  const directPeer = useMemo(() => {
    if (activeRoom?.type !== 'direct') return null;
    return (activeRoom.members || []).find(
      (m) => String(m?._id) !== String(user?._id)
    );
  }, [activeRoom, user?._id]);

  const roomMessages = activeRoom ? messages[activeRoom._id] || [] : [];
  const typingInRoom = activeRoom
    ? (typingUsers[activeRoom._id] || []).filter((u) => u.userId !== user?._id)
    : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages, typingInRoom]);

  if (!activeRoom) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-950">
        <div className="text-center animate-fade-in">
          <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-gray-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
              />
            </svg>
          </div>
          <p className="text-gray-500 text-sm">Select a chat to start</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-950 min-w-0">
      <div className="px-5 py-3.5 border-b border-gray-800/60 flex items-center gap-3 bg-gray-950/80 backdrop-blur-sm">
        <HeaderAvatar room={activeRoom} directPeer={directPeer} />

        <div className="min-w-0">
          <h2 className="font-semibold text-white text-sm truncate">
            {activeRoom.type === 'direct'
              ? directPeer?.username || 'Direct chat'
              : `#${activeRoom.name}`}
          </h2>
          <p className="text-xs text-gray-500 truncate">
            {activeRoom.type === 'direct'
              ? directPeer?.isOnline
                ? 'Online'
                : directPeer?.lastSeen
                ? `Last seen ${formatDistanceToNowStrict(new Date(directPeer.lastSeen), { addSuffix: true })}`
                : 'Offline'
              : `${activeRoom.members?.length || 0} members`}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {activeRoom.type === 'direct' && (
            <>
              <button
                className="btn-ghost p-2"
                title="Voice call"
                disabled={status !== 'idle'}
                onClick={() => startCall({ room: activeRoom, meId: user?._id, isVideo: false })}
                type="button"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </button>
              <button
                className="btn-ghost p-2"
                title="Video call"
                disabled={status !== 'idle'}
                onClick={() => startCall({ room: activeRoom, meId: user?._id, isVideo: true })}
                type="button"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14m0-4v4M4 6h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2z" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-3">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : roomMessages.length === 0 ? (
          <div className="text-center py-12 text-gray-600 text-sm">
            No messages yet. Say hi!
          </div>
        ) : (
          roomMessages.map((msg, i) => {
            const prev = roomMessages[i - 1];
            const showAvatar =
              !prev ||
              prev.sender?._id !== msg.sender?._id ||
              new Date(msg.createdAt) - new Date(prev.createdAt) > 5 * 60 * 1000;
            return <Message key={msg._id} message={msg} showAvatar={showAvatar} />;
          })
        )}

        <TypingIndicator users={typingInRoom} />
        <div ref={bottomRef} />
      </div>

      <MessageInput />
      <CallModal />
    </div>
  );
}
