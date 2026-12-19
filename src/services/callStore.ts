import { create } from 'zustand';
import type { CallLifecycleState, CallMediaType, IncomingCallOffer } from './webrtcService';

export interface ActiveCallSession {
  mediaType: CallMediaType;
  peerLabel: string;
  lifecycle: CallLifecycleState;
  statusDetail: string;
  muted: boolean;
  cameraOff: boolean;
}

type CallStarterFn = (opts: {
  channelId: string;
  mediaType: CallMediaType;
  peerLabel: string;
  targetName?: string;
}) => Promise<void>;

interface CallStoreState {
  incomingCall: IncomingCallOffer | null;
  activeCall: ActiveCallSession | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  lastCallNotice: string;
  startCallHandler: CallStarterFn | null;
  acceptHandler: (() => Promise<void>) | null;
  rejectHandler: (() => Promise<void>) | null;
  endHandler: (() => Promise<void>) | null;
  toggleMuteHandler: (() => boolean) | null;
  toggleCamHandler: (() => boolean) | null;
  setIncomingCall: (offer: IncomingCallOffer | null) => void;
  setActiveCall: (call: ActiveCallSession | null) => void;
  updateLifecycle: (lifecycle: CallLifecycleState, statusDetail?: string) => void;
  setStreams: (local: MediaStream | null, remote: MediaStream | null) => void;
  setNotice: (msg: string) => void;
  registerHandlers: (handlers: {
    startCallHandler: CallStarterFn;
    acceptHandler: () => Promise<void>;
    rejectHandler: () => Promise<void>;
    endHandler: () => Promise<void>;
    toggleMuteHandler: () => boolean;
    toggleCamHandler: () => boolean;
  }) => void;
  initiateCall: CallStarterFn;
}

export const useCallStore = create<CallStoreState>((set, get) => ({
  incomingCall: null,
  activeCall: null,
  localStream: null,
  remoteStream: null,
  lastCallNotice: '',
  startCallHandler: null,
  acceptHandler: null,
  rejectHandler: null,
  endHandler: null,
  toggleMuteHandler: null,
  toggleCamHandler: null,

  setIncomingCall: (offer) => set({ incomingCall: offer }),
  setActiveCall: (call) => set({ activeCall: call }),
  updateLifecycle: (lifecycle, statusDetail) =>
    set((s) =>
      s.activeCall
        ? {
            activeCall: {
              ...s.activeCall,
              lifecycle,
              statusDetail: statusDetail ?? s.activeCall.statusDetail,
            },
          }
        : s
    ),
  setStreams: (localStream, remoteStream) => set({ localStream, remoteStream }),
  setNotice: (lastCallNotice) => set({ lastCallNotice }),

  registerHandlers: (handlers) => set(handlers),

  initiateCall: async (opts) => {
    const fn = get().startCallHandler;
    if (!fn) {
      set({ lastCallNotice: 'Join a family room first before placing calls.' });
      return;
    }
    await fn(opts);
  },
}));
