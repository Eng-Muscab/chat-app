import { useState, useRef, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useChatStore } from '../../context/chatStore';
import { getSocket } from '../../utils/socket';
import { useAuthStore } from '../../context/authStore';
import { uploadFile } from '../../utils/upload';

export default function MessageInput() {
  const [content, setContent] = useState('');
  const { sendMessage, sendAudioMessage, activeRoom, replyTo, clearReplyTo } = useChatStore();
  const { user } = useAuthStore();
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [isRecording, setIsRecording] = useState(false);
  const [uploading, setUploading] = useState(false);

  const directPeer =
    activeRoom?.type === 'direct'
      ? (activeRoom.members || []).find((m) => String(m?._id) !== String(user?._id))
      : null;

  const stopTyping = useCallback(() => {
    if (isTypingRef.current && activeRoom) {
      getSocket()?.emit('typing:stop', { roomId: activeRoom._id });
      isTypingRef.current = false;
    }
  }, [activeRoom]);

  const handleTyping = useCallback(() => {
    if (!activeRoom) return;
    if (!isTypingRef.current) {
      getSocket()?.emit('typing:start', { roomId: activeRoom._id });
      isTypingRef.current = true;
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 2000);
  }, [activeRoom, stopTyping]);

  useEffect(() => () => clearTimeout(typingTimeoutRef.current), []);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const text = content.trim();
    if (!text || !activeRoom) return;
    sendMessage(text);
    setContent('');
    stopTyping();
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (e) => {
    setContent(e.target.value);
    handleTyping();
    // Auto-resize
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
    }
  };

  const startRecording = async () => {
    if (!activeRoom) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (evt) => {
        if (evt.data?.size) chunksRef.current.push(evt.data);
      };

      recorder.onstop = async () => {
        try {
          stream.getTracks().forEach((t) => t.stop());
        } catch {}
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 5 * 1024 * 1024) {
          toast.error('Voice note too large (max 5MB)');
          return;
        }
        setUploading(true);
        try {
          const file = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type });
          const res = await uploadFile(file);
          sendAudioMessage(res.url);
        } catch (err) {
          toast.error(err.response?.data?.message || 'Voice upload failed');
        } finally {
          setUploading(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      toast('Recording... click stop to send');
    } catch {
      toast.error('Microphone permission denied');
    }
  };

  const pickAndSendImage = async () => {
    if (!activeRoom) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image too large (max 5MB)');
        return;
      }
      setUploading(true);
      try {
        const res = await uploadFile(file);
        sendMessage(res.url, { type: 'image' });
      } catch (err) {
        toast.error(err.response?.data?.message || 'Upload failed');
      } finally {
        setUploading(false);
      }
    };
    input.click();
  };

  const stopRecording = () => {
    const r = recorderRef.current;
    if (!r) return;
    try {
      r.stop();
    } catch {}
    setIsRecording(false);
  };

  return (
    <div className="px-4 pb-4 pt-2">
      {replyTo ? (
        <div className="mb-2 px-3 py-2 rounded-2xl bg-gray-900 border border-gray-800 flex items-start gap-3">
          <div className="w-1.5 self-stretch rounded-full bg-brand-500" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-400">Replying to <span className="text-gray-200 font-medium">{replyTo.sender?.username || 'message'}</span></p>
            <p className="text-xs text-gray-500 truncate">{replyTo.type === 'audio' ? 'Voice note' : replyTo.content}</p>
          </div>
          <button type="button" onClick={clearReplyTo} className="btn-ghost p-1.5" title="Cancel reply">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ) : null}
      <div className="flex items-end gap-2 bg-gray-800/80 border border-gray-700/60 rounded-2xl px-4 py-3 focus-within:border-brand-500/40 transition-colors">
        <button
          type="button"
          onClick={pickAndSendImage}
          disabled={!activeRoom || uploading || isRecording}
          className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all bg-gray-700/60 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Send image"
        >
          <svg className="w-4 h-4 text-gray-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11a3 3 0 106 0 3 3 0 00-6 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 15l-5-5L5 21" />
          </svg>
        </button>
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={!activeRoom}
          className={`flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
            isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700/60 hover:bg-gray-700'
          } disabled:opacity-30 disabled:cursor-not-allowed`}
          title={isRecording ? 'Stop & send voice note' : 'Record voice note'}
        >
          {isRecording ? (
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 6h12v12H6z" />
            </svg>
          ) : (
            <svg className="w-4 h-4 text-gray-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 10v2a7 7 0 01-14 0v-2" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19v4m-4 0h8" />
            </svg>
          )}
        </button>
        <textarea
          ref={textareaRef}
          rows={1}
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={activeRoom ? (activeRoom.type === 'direct' ? `Message ${directPeer?.username || 'friend'}...` : `Message #${activeRoom.name}...`) : 'Select a room...'}
          disabled={!activeRoom}
          className="flex-1 bg-transparent text-gray-100 text-sm placeholder-gray-500 resize-none outline-none leading-relaxed max-h-28 disabled:cursor-not-allowed"
          style={{ height: '24px' }}
        />
        <button
          onClick={handleSubmit}
          disabled={!content.trim() || !activeRoom || uploading || isRecording}
          className="flex-shrink-0 w-8 h-8 bg-brand-500 hover:bg-brand-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-xl flex items-center justify-center transition-all"
        >
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
      <p className="text-xs text-gray-600 mt-1.5 px-1">
        Enter to send · Shift+Enter for new line
      </p>
    </div>
  );
}
