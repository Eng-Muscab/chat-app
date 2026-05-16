import { useEffect } from 'react';
import { getSocket } from '../utils/socket';
import { useChatStore } from '../context/chatStore';
import { useCallStore } from '../context/callStore';
import { useAuthStore } from '../context/authStore';
import { useSettingsStore } from '../context/settingsStore';
import { ensureAudioReady, Sounds } from '../utils/sound';
import toast from 'react-hot-toast';

export const useSocket = () => {
  const { addMessage, updateMessage, setOnlineUsers, setTyping, activeRoom, markRoomRead } = useChatStore();
  const { user } = useAuthStore();
  const { onIncoming, onAnswer, onRemoteIce, reset, onRinging, onUnavailable } = useCallStore();
  const { soundsEnabled, soundVolume, notificationsEnabled } = useSettingsStore();

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.on('message:new', (message) => {
      addMessage(message);

      if (
        notificationsEnabled &&
        document.hidden &&
        'Notification' in window &&
        Notification.permission === 'granted' &&
        message?.sender?._id &&
        String(message.sender._id) !== String(user?._id)
      ) {
        const body =
          message.type === 'audio'
            ? 'Voice note'
            : message.type === 'image'
            ? 'Photo'
            : message.content;
        new Notification(message.sender?.username || 'New message', { body });
      }

      if (!soundsEnabled) return;
      if (message?.sender?._id && String(message.sender._id) === String(user?._id)) return;
      // Only play for the currently open chat to avoid spamming
      if (activeRoom?._id && String(activeRoom._id) === String(message.room)) {
        ensureAudioReady().then(() => Sounds.messageIn({ volume: soundVolume })).catch(() => {});
        // Mark read immediately if I'm viewing this room
        socket.emit('message:read', { roomId: activeRoom._id });
      }
    });
    socket.on('message:updated', updateMessage);
    socket.on('users:online', setOnlineUsers);
    socket.on('typing:update', ({ userId, username, isTyping, roomId }) => {
      setTyping(roomId, userId, username, isTyping);
    });

    socket.on('call:incoming', onIncoming);
    socket.on('call:answer', onAnswer);
    socket.on('call:ice', onRemoteIce);
    socket.on('call:end', ({ reason } = {}) => {
      if (reason === 'missed') toast('Missed call');
      if (reason === 'declined') toast('Call declined');
      reset();
    });
    socket.on('call:ringing', onRinging);
    socket.on('call:unavailable', () => {
      toast.error('User is offline or unavailable');
      onUnavailable();
    });
    socket.on('room:read', ({ roomId, userId }) => {
      markRoomRead(roomId, userId);
    });

    return () => {
      socket.off('message:new');
      socket.off('message:updated', updateMessage);
      socket.off('users:online', setOnlineUsers);
      socket.off('typing:update');
      socket.off('call:incoming', onIncoming);
      socket.off('call:answer', onAnswer);
      socket.off('call:ice', onRemoteIce);
      socket.off('call:end');
      socket.off('call:ringing', onRinging);
      socket.off('call:unavailable');
      socket.off('room:read');
    };
  }, [
    addMessage,
    updateMessage,
    setOnlineUsers,
    setTyping,
    onIncoming,
    onAnswer,
    onRemoteIce,
    reset,
    onRinging,
    onUnavailable,
    soundsEnabled,
    soundVolume,
    notificationsEnabled,
    user?._id,
    activeRoom?._id,
  ]);
};
