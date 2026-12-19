import { useEffect, useRef } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { useAppStore } from '../../store/useAppStore';
import { useCallStore } from '../../services/callStore';
import { WebRtcCallClient, type IncomingCallOffer } from '../../services/webrtcService';
import { logFamilyActivity } from '../../services/familyRoomService';

export default function GlobalCallOverlay() {
  const { activeRoomId, userName, userId } = useAppStore();
  const {
    incomingCall,
    activeCall,
    localStream,
    remoteStream,
    lastCallNotice,
    setIncomingCall,
    setActiveCall,
    updateLifecycle,
    setStreams,
    setNotice,
    registerHandlers,
  } = useCallStore();

  const clientRef = useRef<WebRtcCallClient | null>(null);
  const incomingRef = useRef<IncomingCallOffer | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    incomingRef.current = incomingCall;
  }, [incomingCall]);

  useEffect(() => {
    if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
  }, [localStream, activeCall]);

  useEffect(() => {
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = remoteStream;
  }, [remoteStream, activeCall]);

  useEffect(() => {
    if (!activeRoomId || !userName) return;

    const client = new WebRtcCallClient(activeRoomId, userName, userId, {
      onIncomingOffer: (offer) => {
        setIncomingCall(offer);
        if (Capacitor.isNativePlatform()) {
          LocalNotifications.schedule({
            notifications: [
              {
                id: Math.floor(Date.now() % 100000),
                title: `Incoming ${offer.mediaType === 'video' ? 'Video' : 'Voice'} Call`,
                body: `${offer.from} is calling inside FamilyPlayer`,
              },
            ],
          }).catch(() => {});
        }
      },
      onRemoteStream: (stream) => {
        const curLocal = useCallStore.getState().localStream;
        setStreams(curLocal, stream);
      },
      onStateChange: (state, detail) => {
        updateLifecycle(state, detail);
      },
      onCallEnded: (reason) => {
        setStreams(null, null);
        setActiveCall(null);
        setNotice(reason);
      },
    });
    clientRef.current = client;

    registerHandlers({
      startCallHandler: async ({ channelId, mediaType, peerLabel, targetName }) => {
        setNotice('');
        try {
          setActiveCall({
            mediaType,
            peerLabel,
            lifecycle: 'created',
            statusDetail: 'Checking permissions & preparing call...',
            muted: false,
            cameraOff: false,
          });
          const local = await client.startCall({ channelId, mediaType, targetName });
          setStreams(local, null);
          logFamilyActivity({
            roomId: activeRoomId,
            actorName: userName,
            eventType: 'call',
            title: `${userName} started a ${mediaType} call with ${peerLabel}`,
            targetTab: 'chat',
          });
        } catch (err) {
          setActiveCall(null);
          setStreams(null, null);
          setNotice(err instanceof Error ? err.message : 'Unable to start call.');
        }
      },
      acceptHandler: async () => {
        const offer = incomingRef.current;
        if (!offer) return;
        setIncomingCall(null);
        setNotice('');
        try {
          setActiveCall({
            mediaType: offer.mediaType,
            peerLabel: offer.from,
            lifecycle: 'accepted',
            statusDetail: 'Joining call...',
            muted: false,
            cameraOff: false,
          });
          const local = await client.acceptCall(offer);
          setStreams(local, null);
        } catch (err) {
          setActiveCall(null);
          setStreams(null, null);
          setNotice(err instanceof Error ? err.message : 'Could not accept call.');
        }
      },
      rejectHandler: async () => {
        const offer = incomingRef.current;
        if (offer) {
          await client.rejectCall(offer.callId);
          setIncomingCall(null);
        }
      },
      endHandler: async () => {
        await client.endCall();
        setStreams(null, null);
        setActiveCall(null);
      },
      toggleMuteHandler: () => {
        const muted = client.toggleMute();
        const cur = useCallStore.getState().activeCall;
        if (cur) setActiveCall({ ...cur, muted });
        return muted;
      },
      toggleCamHandler: () => {
        const cameraOff = client.toggleCamera();
        const cur = useCallStore.getState().activeCall;
        if (cur) setActiveCall({ ...cur, cameraOff });
        return cameraOff;
      },
    });

    return () => {
      client.destroy();
      clientRef.current = null;
    };
  }, [activeRoomId, userName, userId]);

  const { acceptHandler, rejectHandler, endHandler, toggleMuteHandler, toggleCamHandler } =
    useCallStore();

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Notice Banner (permission error / missed / declined) */}
      {lastCallNotice && !activeCall && !incomingCall && (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:w-96 z-50 rounded-2xl bg-[#0c291b] border-2 border-[#fbbf24] p-3.5 shadow-2xl flex items-center justify-between gap-3">
          <p className="text-xs font-bold text-[#fbbf24]">{lastCallNotice}</p>
          <button
            onClick={() => setNotice('')}
            className="w-8 h-8 rounded-lg bg-[#164730] text-white flex items-center justify-center"
            aria-label="Dismiss call notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Global Incoming Call Ring Modal (Works from ANY screen!) */}
      {incomingCall && !activeCall && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl fp-wave-hero p-6 text-center space-y-5">
            <div className="w-20 h-20 rounded-full mx-auto bg-[#0c291b]/90 border-4 border-[#fbbf24] flex items-center justify-center text-3xl animate-pulse">
              {incomingCall.mediaType === 'video' ? '📹' : '📞'}
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#fef08a]">
                Incoming {incomingCall.mediaType === 'video' ? 'HD Video' : 'Voice'} Call
              </p>
              <h3 className="text-2xl font-extrabold text-white mt-1">{incomingCall.from}</h3>
              <p className="text-xs text-[#dcfce7] mt-1">
                Explicit accept required before mic/camera activate
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => rejectHandler?.()}
                className="flex-1 min-h-[54px] rounded-2xl fp-danger bg-[#e11d48] text-white font-extrabold flex items-center justify-center gap-2"
              >
                <PhoneOff className="w-5 h-5" /> Decline
              </button>
              <button
                onClick={() => acceptHandler?.()}
                className="flex-1 min-h-[54px] rounded-2xl bg-[#22C55E] text-[#052e16] font-extrabold flex items-center justify-center gap-2"
              >
                <Phone className="w-5 h-5" /> Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Call Overlay */}
      {activeCall && (
        <div className="fixed inset-0 z-[70] bg-[#052e16] flex flex-col">
          <div className="p-4 flex items-center justify-between border-b border-[#3f7e52] bg-[#0c291b]">
            <div>
              <p className="text-base font-extrabold text-white">{activeCall.peerLabel}</p>
              <p className="text-xs font-bold text-[#4ade80]">
                {activeCall.lifecycle.toUpperCase()} • {activeCall.statusDetail}
              </p>
            </div>
            <button
              onClick={() => endHandler?.()}
              className="min-h-[48px] px-4 rounded-xl fp-danger bg-[#e11d48] text-white font-extrabold text-sm flex items-center gap-1.5"
            >
              <PhoneOff className="w-4 h-4" /> End
            </button>
          </div>

          <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
            {activeCall.mediaType === 'video' ? (
              <>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain"
                />
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="absolute bottom-4 right-4 w-32 sm:w-44 aspect-[3/4] rounded-2xl object-cover border-2 border-[#4ade80] shadow-xl bg-[#0c291b]"
                />
              </>
            ) : (
              <div className="text-center space-y-3 p-6">
                <div className="w-28 h-28 rounded-full mx-auto bg-[#164730] border-4 border-[#4ade80] flex items-center justify-center text-4xl">
                  🎧
                </div>
                <p className="text-xl font-extrabold text-white">{activeCall.peerLabel}</p>
                <p className="text-sm text-[#86efac]">{activeCall.statusDetail}</p>
              </div>
            )}
          </div>

          <div className="p-5 bg-[#0c291b] border-t border-[#3f7e52] flex items-center justify-center gap-4">
            <button
              onClick={() => toggleMuteHandler?.()}
              className={`min-w-[60px] min-h-[60px] rounded-2xl flex items-center justify-center ${
                activeCall.muted
                  ? 'fp-danger bg-[#e11d48] text-white'
                  : 'bg-[#164730] border border-[#3f7e52] text-white'
              }`}
              aria-label={activeCall.muted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {activeCall.muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            {activeCall.mediaType === 'video' && (
              <button
                onClick={() => toggleCamHandler?.()}
                className={`min-w-[60px] min-h-[60px] rounded-2xl flex items-center justify-center ${
                  activeCall.cameraOff
                    ? 'fp-danger bg-[#e11d48] text-white'
                    : 'bg-[#164730] border border-[#3f7e52] text-white'
                }`}
                aria-label={activeCall.cameraOff ? 'Turn camera on' : 'Turn camera off'}
              >
                {activeCall.cameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </button>
            )}

            <button
              onClick={() => endHandler?.()}
              className="min-w-[60px] min-h-[60px] px-6 rounded-2xl fp-danger bg-[#e11d48] text-white font-extrabold flex items-center gap-2"
            >
              <PhoneOff className="w-6 h-6" /> Hang Up
            </button>
          </div>
        </div>
      )}
    </>
  );
}
