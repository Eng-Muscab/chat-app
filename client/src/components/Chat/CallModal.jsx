import { useEffect, useRef } from 'react';
import { useCallStore } from '../../context/callStore';

export default function CallModal() {
  const {
    status,
    otherUser,
    localStream,
    remoteStream,
    isVideo,
    acceptIncoming,
    declineIncoming,
    endCall,
  } = useCallStore();

  const remoteAudioRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localVideoRef = useRef(null);

  useEffect(() => {
    const el = remoteAudioRef.current;
    if (!el) return;
    el.srcObject = remoteStream || null;
    el.play?.().catch(() => {});
  }, [remoteStream]);

  useEffect(() => {
    if (!isVideo) return;
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream || null;
      remoteVideoRef.current.play?.().catch(() => {});
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream || null;
      localVideoRef.current.play?.().catch(() => {});
    }
  }, [isVideo, remoteStream, localStream]);

  if (status === 'idle') return null;

  const title =
    status === 'incoming'
      ? `Incoming call from ${otherUser?.username || 'Unknown'}`
      : status === 'calling'
      ? `Calling ${otherUser?.username || '...'}`
      : `In call with ${otherUser?.username || '...'}`
  ;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-sm animate-slide-up">
        <h3 className="font-semibold text-white mb-1">{title}</h3>
        <p className="text-xs text-gray-500 mb-5">
          {localStream ? 'Microphone enabled' : 'Requesting microphone...'}
        </p>

        <audio ref={remoteAudioRef} autoPlay />
        {isVideo ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-40 rounded-xl bg-black object-cover" />
            <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-40 rounded-xl bg-black object-cover" />
          </div>
        ) : null}

        <div className="flex gap-2">
          {status === 'incoming' ? (
            <>
              <button onClick={declineIncoming} className="flex-1 btn-ghost text-sm py-2.5">
                Decline
              </button>
              <button onClick={acceptIncoming} className="flex-1 btn-primary text-sm">
                Accept
              </button>
            </>
          ) : (
            <button onClick={endCall} className="w-full btn-primary text-sm bg-red-600 hover:bg-red-700">
              End call
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
