import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { useAuthStore } from '../../context/authStore';
import { useChatStore } from '../../context/chatStore';

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

function Avatar({ user }) {
  const colors = ['bg-brand-600', 'bg-purple-600', 'bg-blue-600', 'bg-orange-600', 'bg-pink-600'];
  const color = colors[(user?.username?.charCodeAt(0) || 0) % colors.length];
  if (user?.avatar) return <img src={user.avatar} alt={user.username} className="w-8 h-8 rounded-full object-cover" />;
  return (
    <div className={`w-8 h-8 ${color} rounded-full flex items-center justify-center text-xs font-medium text-white flex-shrink-0`}>
      {(user?.username || '?').slice(0, 2).toUpperCase()}
    </div>
  );
}

export default function Message({ message, showAvatar = true }) {
  const { user } = useAuthStore();
  const { reactToMessage, deleteMessage, editMessage, setReplyTo, activeRoom, rooms, openDirectChat, sendMessage } = useChatStore();
  const [showActions, setShowActions] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);

  useEffect(() => {
    if (!isEditing) setDraft(message.content);
  }, [message.content, isEditing]);

  const isOwn = message.sender?._id === user?._id;
  const isSystem = message.type === 'system';
  const isDeleted = message.isDeleted;
  const canModify = isOwn && !isDeleted && (Date.now() - new Date(message.createdAt).getTime() < 5 * 60 * 1000);
  const isDirect = activeRoom?.type === 'direct';
  const directPeer =
    isDirect ? (activeRoom.members || []).find((m) => String(m?._id) !== String(user?._id)) : null;
  const isRead = isOwn && isDirect && (message.readBy || []).includes(directPeer?._id);

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="text-xs text-gray-500 bg-gray-800/50 px-3 py-1 rounded-full">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`flex gap-2.5 group px-4 py-1 hover:bg-gray-900/30 ${isOwn ? 'flex-row-reverse' : ''}`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowEmojiPicker(false); }}
    >
      {/* Avatar */}
      <div className="flex-shrink-0 mt-1">
        {showAvatar ? <Avatar user={message.sender} /> : <div className="w-8" />}
      </div>

      {/* Bubble */}
      <div className={`max-w-[70%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        {showAvatar && (
          <div className={`flex items-baseline gap-2 mb-1 ${isOwn ? 'flex-row-reverse' : ''}`}>
            <span className="text-xs font-medium text-gray-300">{message.sender?.username}</span>
            <span className="text-xs text-gray-600">
              {format(new Date(message.createdAt), 'HH:mm')}
            </span>
          </div>
        )}

        <div className="relative">
          <div className={`px-3.5 py-2.5 text-sm leading-relaxed ${
            isDeleted
              ? 'bg-gray-800/50 text-gray-500 italic rounded-2xl'
              : isOwn
              ? 'message-bubble-own'
              : 'message-bubble-other'
          }`}>
            {isEditing ? (
              <div className="space-y-2">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={2}
                  className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none"
                />
                <div className={`flex gap-2 ${isOwn ? 'justify-end' : ''}`}>
                  <button
                    type="button"
                    className="btn-ghost text-xs px-3 py-1.5"
                    onClick={() => { setIsEditing(false); setDraft(message.content); }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary text-xs px-3 py-1.5"
                    onClick={() => {
                      const next = draft.trim();
                      if (!next) return;
                      editMessage(message._id, next);
                      setIsEditing(false);
                    }}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                {message.forwardedFrom?.messageId && !isDeleted ? (
                  <div className="text-[11px] opacity-70 mb-1">Forwarded</div>
                ) : null}
                {message.replyTo && !isDeleted ? (
                  <div className="mb-1 px-2.5 py-2 rounded-xl bg-black/10 border border-white/10">
                    <div className="text-[11px] text-gray-300 font-medium truncate">
                      {message.replyTo.sender?.username || 'Message'}
                    </div>
                    <div className="text-[11px] text-gray-400 truncate">
                      {message.replyTo.type === 'audio' ? 'Voice note' : message.replyTo.content}
                    </div>
                  </div>
                ) : null}
                {message.type === 'image' && !isDeleted ? (
                  <div className="min-w-[220px]">
                    <img src={message.content} alt="Image" className="w-full max-w-xs rounded-xl object-cover" />
                  </div>
                ) : message.type === 'audio' && !isDeleted ? (
                  <div className="min-w-[220px]">
                    <audio controls src={message.content} className="w-full" />
                  </div>
                ) : (
                  <>
                    {message.content}
                    {message.isEdited && !isDeleted && (
                      <span className="text-xs opacity-50 ml-1">(edited)</span>
                    )}
                  </>
                )}
              </>
            )}
          </div>
          {isOwn && !isDeleted && (
            <div className={`mt-1 text-[11px] opacity-60 ${isOwn ? 'text-right' : ''}`}>
              {isRead ? '✓✓' : '✓'}
            </div>
          )}

          {/* Reactions */}
          {message.reactions?.length > 0 && (
            <div className={`flex flex-wrap gap-1 mt-1 ${isOwn ? 'justify-end' : ''}`}>
              {message.reactions.map((r) => (
                <button
                  key={r.emoji}
                  onClick={() => reactToMessage(message._id, r.emoji)}
                  className="flex items-center gap-1 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-full px-2 py-0.5 text-xs transition-colors"
                >
                  <span>{r.emoji}</span>
                  <span className="text-gray-400">{r.users.length}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Action toolbar */}
        {showActions && !isDeleted && !isEditing && (
          <div className={`flex items-center gap-1 mt-1 animate-fade-in ${isOwn ? 'flex-row-reverse' : ''}`}>
            {/* Emoji reactions */}
            <div className="relative">
              <button
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="text-gray-500 hover:text-gray-300 p-1 rounded-lg hover:bg-gray-800 text-xs transition-colors"
              >
                😊
              </button>
              {showEmojiPicker && (
                <div className={`absolute bottom-7 ${isOwn ? 'right-0' : 'left-0'} flex gap-1 bg-gray-800 border border-gray-700 rounded-xl p-2 shadow-xl z-10`}>
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => { reactToMessage(message._id, emoji); setShowEmojiPicker(false); }}
                      className="hover:scale-125 transition-transform text-base"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* Delete (own messages only) */}
            <button
              onClick={() => setReplyTo(message)}
              className="text-gray-500 hover:text-gray-300 p-1 rounded-lg hover:bg-gray-800 transition-colors"
              title="Reply"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h6a4 4 0 014 4v7l-4-4H7a4 4 0 01-4-4v-3z" />
              </svg>
            </button>

            <button
              onClick={() => {
                if (!activeRoom) return;
                sendMessage(message.type === 'audio' ? message.content : message.content, {
                  type: message.type,
                  forwardedFrom: { messageId: message._id, sender: message.sender?._id, senderName: message.sender?.username },
                });
              }}
              className="text-gray-500 hover:text-gray-300 p-1 rounded-lg hover:bg-gray-800 transition-colors"
              title="Forward (to this chat)"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h10v10M7 17L17 7" />
              </svg>
            </button>

            {canModify && (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-gray-500 hover:text-gray-300 p-1 rounded-lg hover:bg-gray-800 transition-colors"
                  title="Edit"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => deleteMessage(message._id)}
                  className="text-gray-500 hover:text-red-400 p-1 rounded-lg hover:bg-gray-800 transition-colors"
                  title="Delete"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
