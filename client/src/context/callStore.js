import { create } from 'zustand';
import { getSocket } from '../utils/socket';
import { ensureAudioReady, startRingtone } from '../utils/sound';
import { useSettingsStore } from './settingsStore';

function loadIceServers() {
  const raw = import.meta.env.VITE_ICE_SERVERS;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch {
      // ignore
    }
  }
  return [{ urls: 'stun:stun.l.google.com:19302' }];
}

const rtcConfig = {
  iceServers: loadIceServers(),
};

function pickOtherUser(room, meId) {
  const members = room?.members || [];
  return members.find((m) => m?._id && String(m._id) !== String(meId)) || null;
}

export const useCallStore = create((set, get) => ({
  status: 'idle', // idle | calling | incoming | inCall
  roomId: null,
  otherUser: null,
  offer: null,
  isVideo: false,
  callId: null,
  pc: null,
  localStream: null,
  remoteStream: null,
  stopRingtone: null,

  reset: () => {
    const { pc, localStream, stopRingtone } = get();
    try {
      pc?.close();
    } catch {}
    try {
      localStream?.getTracks?.().forEach((t) => t.stop());
    } catch {}
    try {
      stopRingtone?.();
    } catch {}
    set({
      status: 'idle',
      roomId: null,
      otherUser: null,
      offer: null,
      isVideo: false,
      callId: null,
      pc: null,
      localStream: null,
      remoteStream: null,
      stopRingtone: null,
    });
  },

  startCall: async ({ room, meId, isVideo = false }) => {
    const otherUser = pickOtherUser(room, meId);
    if (!otherUser?._id) return;

    const socket = getSocket();
    if (!socket) return;

    set({ status: 'calling', roomId: room._id, otherUser, isVideo: !!isVideo });

    const pc = new RTCPeerConnection(rtcConfig);
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socket.emit('call:ice', {
          toUserId: otherUser._id,
          roomId: room._id,
          candidate: e.candidate,
        });
      }
    };
    pc.ontrack = (e) => {
      const [stream] = e.streams || [];
      if (stream) set({ remoteStream: stream });
    };

    const localStream = await navigator.mediaDevices.getUserMedia(
      isVideo ? { audio: true, video: true } : { audio: true }
    );
    localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));

    set({ pc, localStream });

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socket.emit('call:offer', {
      toUserId: otherUser._id,
      roomId: room._id,
      offer,
      isVideo: !!isVideo,
    });
  },

  onIncoming: ({ fromUser, roomId, offer, isVideo = false, callId = null }) => {
    const { soundsEnabled, soundVolume } = useSettingsStore.getState();
    let stop = null;
    if (soundsEnabled) {
      ensureAudioReady().then(() => {
        stop = startRingtone({ volume: Math.max(0.2, soundVolume * 0.75) });
        set({ stopRingtone: stop });
      }).catch(() => {});
    }
    set({ status: 'incoming', otherUser: fromUser, roomId, offer, isVideo: !!isVideo, callId });
  },

  acceptIncoming: async () => {
    const { otherUser, roomId, offer, isVideo, callId } = get();
    const socket = getSocket();
    if (!socket || !otherUser?._id || !roomId || !offer) return;

    const pc = new RTCPeerConnection(rtcConfig);
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socket.emit('call:ice', {
          toUserId: otherUser._id,
          roomId,
          candidate: e.candidate,
        });
      }
    };
    pc.ontrack = (e) => {
      const [stream] = e.streams || [];
      if (stream) set({ remoteStream: stream });
    };

    const localStream = await navigator.mediaDevices.getUserMedia(
      isVideo ? { audio: true, video: true } : { audio: true }
    );
    localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));

    set({ pc, localStream, status: 'inCall' });
    try {
      get().stopRingtone?.();
    } catch {}
    set({ stopRingtone: null });

    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    socket.emit('call:answer', { toUserId: otherUser._id, roomId, answer, callId });
  },

  declineIncoming: () => {
    const { otherUser, roomId, callId } = get();
    const socket = getSocket();
    if (socket && otherUser?._id && roomId) {
      socket.emit('call:end', { toUserId: otherUser._id, roomId, reason: 'declined', callId });
    }
    get().reset();
  },

  onAnswer: async ({ answer, callId = null }) => {
    const { pc } = get();
    if (!pc) return;
    await pc.setRemoteDescription(answer);
    set({ status: 'inCall', callId });
  },

  onRemoteIce: async ({ candidate }) => {
    const { pc } = get();
    if (!pc) return;
    try {
      await pc.addIceCandidate(candidate);
    } catch {
      // ignore
    }
  },

  endCall: () => {
    const { otherUser, roomId, callId } = get();
    const socket = getSocket();
    if (socket && otherUser?._id && roomId) {
      socket.emit('call:end', { toUserId: otherUser._id, roomId, reason: 'ended', callId });
    }
    get().reset();
  },

  onRinging: ({ callId }) => {
    if (!callId) return;
    set({ callId });
  },

  onUnavailable: () => {
    get().reset();
  },
}));
