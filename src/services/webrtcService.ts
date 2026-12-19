import type { RealtimeChannel } from '@supabase/supabase-js';
import { ensureAnonymousAuth, supabase } from '../lib/supabase';
import { ensureMediaCallPermissions } from './nativeBridge';
import { dispatchCallWakePush } from './pushService';

export type CallMediaType = 'audio' | 'video';

export type CallLifecycleState =
  | 'idle'
  | 'created'
  | 'ringing'
  | 'accepted'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'ended'
  | 'rejected'
  | 'missed'
  | 'failed';

export interface IncomingCallOffer {
  callId: string;
  roomId: string;
  channelId: string;
  from: string;
  fromUserId?: string;
  targetName?: string;
  mediaType: CallMediaType;
  sdp: RTCSessionDescriptionInit;
}

export interface WebRtcCallCallbacks {
  onIncomingOffer: (offer: IncomingCallOffer) => void;
  onRemoteStream: (stream: MediaStream) => void;
  onStateChange: (state: CallLifecycleState, detail?: string) => void;
  onCallEnded: (reason: string) => void;
}

const FALLBACK_ICE: RTCIceServer[] = [
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.l.google.com:19302' },
];

async function fetchIceServers(): Promise<RTCIceServer[]> {
  try {
    const { data, error } = await supabase.functions.invoke('turn-credentials');
    if (!error && Array.isArray(data?.iceServers) && data.iceServers.length > 0) {
      return data.iceServers as RTCIceServer[];
    }
  } catch {}
  return FALLBACK_ICE;
}

export class WebRtcCallClient {
  private roomId: string;
  private userName: string;
  private userId: string;
  private callbacks: WebRtcCallCallbacks;
  private channel: RealtimeChannel;
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private activeCallId: string | null = null;
  private pendingCandidates: RTCIceCandidateInit[] = [];
  private ringTimeoutId: number | null = null;

  constructor(
    roomId: string,
    userName: string,
    userId: string,
    callbacks: WebRtcCallCallbacks
  ) {
    this.roomId = roomId || 'default_room';
    this.userName = userName;
    this.userId = userId;
    this.callbacks = callbacks;

    this.channel = supabase
      .channel(`fp_room_calls_${this.roomId}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'call-offer' }, ({ payload }) => {
        if (!payload || payload.callId === this.activeCallId) return;
        // Filter targeted 1-on-1 call offers unless addressed to current user or Family Group
        if (
          payload.targetName &&
          payload.targetName.toLowerCase() !== this.userName.toLowerCase()
        ) {
          return;
        }
        this.callbacks.onIncomingOffer(payload as IncomingCallOffer);
      })
      .on('broadcast', { event: 'call-answer' }, async ({ payload }) => {
        if (!this.pc || !payload || payload.callId !== this.activeCallId) return;
        try {
          this.callbacks.onStateChange('connecting', 'Finishing encrypted handshake...');
          await this.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          await this.flushPendingCandidates();
        } catch {
          this.callbacks.onStateChange('failed', 'Could not finalize answer SDP.');
        }
      })
      .on('broadcast', { event: 'ice-candidate' }, async ({ payload }) => {
        if (!payload || payload.callId !== this.activeCallId || !payload.candidate) return;
        if (this.pc && this.pc.remoteDescription) {
          try {
            await this.pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } catch {}
        } else {
          this.pendingCandidates.push(payload.candidate);
        }
      })
      .on('broadcast', { event: 'call-reject' }, ({ payload }) => {
        if (payload?.callId && payload.callId === this.activeCallId) {
          this.clearRingTimeout();
          this.updateCallSessionStatus(payload.callId, 'rejected', `${payload.from || 'Peer'} declined`);
          this.cleanupPeer();
          this.callbacks.onStateChange('rejected', `${payload.from || 'Recipient'} declined.`);
          this.callbacks.onCallEnded(`${payload.from || 'Recipient'} declined the call.`);
        }
      })
      .on('broadcast', { event: 'call-hangup' }, ({ payload }) => {
        if (payload?.callId && payload.callId === this.activeCallId) {
          this.clearRingTimeout();
          this.updateCallSessionStatus(payload.callId, 'ended', `${payload.from || 'Peer'} hung up`);
          this.cleanupPeer();
          this.callbacks.onStateChange('ended');
          this.callbacks.onCallEnded(`${payload.from || 'Caller'} ended the call.`);
        }
      })
      .subscribe();
  }

  private clearRingTimeout(): void {
    if (this.ringTimeoutId !== null) {
      window.clearTimeout(this.ringTimeoutId);
      this.ringTimeoutId = null;
    }
  }

  private async updateCallSessionStatus(callId: string, status: CallLifecycleState, reason?: string): Promise<void> {
    if (this.roomId.startsWith('local_') || !callId) return;
    try {
      await supabase
        .from('call_sessions')
        .update({
          status,
          updated_at: new Date().toISOString(),
          ended_at: ['ended', 'rejected', 'missed', 'failed'].includes(status)
            ? new Date().toISOString()
            : null,
          end_reason: reason || null,
        })
        .eq('id', callId);
    } catch {}
  }

  private async flushPendingCandidates(): Promise<void> {
    if (!this.pc) return;
    const queued = [...this.pendingCandidates];
    this.pendingCandidates = [];
    for (const c of queued) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {}
    }
  }

  private async sendSignal(event: string, payload: Record<string, unknown>): Promise<void> {
    await this.channel.send({
      type: 'broadcast',
      event,
      payload,
    });
  }

  private createPeerConnection(callId: string, iceServers: RTCIceServer[]): RTCPeerConnection {
    const pc = new RTCPeerConnection({
      iceServers,
      iceCandidatePoolSize: 6,
    });
    const remoteStream = new MediaStream();
    this.remoteStream = remoteStream;

    pc.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((track) => remoteStream.addTrack(track));
      if (event.track && !remoteStream.getTracks().includes(event.track)) {
        remoteStream.addTrack(event.track);
      }
      this.callbacks.onRemoteStream(remoteStream);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal('ice-candidate', {
          callId,
          candidate: event.candidate.toJSON(),
        }).catch(() => {});
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        this.clearRingTimeout();
        this.updateCallSessionStatus(callId, 'connected');
        this.callbacks.onStateChange('connected', 'HD Audio/Video Connected');
      } else if (pc.connectionState === 'connecting') {
        this.callbacks.onStateChange('connecting', 'Negotiating route (STUN/TURN)...');
      } else if (pc.connectionState === 'disconnected') {
        this.updateCallSessionStatus(callId, 'reconnecting');
        this.callbacks.onStateChange('reconnecting', 'Network weak — reconnecting...');
      } else if (pc.connectionState === 'failed') {
        this.updateCallSessionStatus(callId, 'failed', 'ICE/NAT route failed');
        this.cleanupPeer();
        this.callbacks.onStateChange('failed', 'Network blocked peer route. Ensure TURN relay or Wi-Fi.');
        this.callbacks.onCallEnded('Connection could not traverse network firewall.');
      }
    };

    return pc;
  }

  private async acquireMediaStream(mediaType: CallMediaType): Promise<MediaStream> {
    const permCheck = await ensureMediaCallPermissions(mediaType === 'video');
    if (!permCheck.ok) {
      throw new Error(permCheck.message || 'Camera/microphone permission denied.');
    }

    return navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video:
        mediaType === 'video'
          ? {
              width: { ideal: 1280, max: 1920 },
              height: { ideal: 720, max: 1080 },
              facingMode: 'user',
            }
          : false,
    });
  }

  async startCall(opts: {
    channelId: string;
    mediaType: CallMediaType;
    targetName?: string;
  }): Promise<MediaStream> {
    this.callbacks.onStateChange('created', 'Preparing camera & microphone...');
    const stream = await this.acquireMediaStream(opts.mediaType);

    const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.activeCallId = callId;
    this.localStream = stream;
    this.pendingCandidates = [];

    const iceServers = await fetchIceServers();
    const pc = this.createPeerConnection(callId, iceServers);
    this.pc = pc;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    const uid = this.userId || (await ensureAnonymousAuth()) || '';
    if (!this.roomId.startsWith('local_') && uid) {
      try {
        await supabase.from('call_sessions').insert({
          id: callId,
          room_id: this.roomId,
          channel_id: opts.channelId,
          caller_id: uid,
          caller_name: this.userName,
          callee_name: opts.targetName || null,
          media_type: opts.mediaType,
          status: 'ringing',
        });
      } catch {}
    }

    this.callbacks.onStateChange('ringing', `Ringing ${opts.targetName || 'Family Group'}...`);

    await this.sendSignal('call-offer', {
      callId,
      roomId: this.roomId,
      channelId: opts.channelId,
      from: this.userName,
      fromUserId: uid,
      targetName: opts.targetName,
      mediaType: opts.mediaType,
      sdp: offer,
    });

    // Trigger remote background/closed wake push via Supabase Edge Function
    dispatchCallWakePush({
      roomId: this.roomId,
      callId,
      callerName: this.userName,
      mediaType: opts.mediaType,
    });

    // Auto-mark missed after 45s if never accepted
    this.clearRingTimeout();
    this.ringTimeoutId = window.setTimeout(() => {
      if (this.activeCallId === callId && pc.connectionState !== 'connected') {
        this.updateCallSessionStatus(callId, 'missed', 'No answer (45s timeout)');
        this.sendSignal('call-hangup', { callId, from: this.userName }).catch(() => {});
        this.cleanupPeer();
        this.callbacks.onStateChange('missed', 'No answer.');
        this.callbacks.onCallEnded('Call timed out — recipient did not answer.');
      }
    }, 45_000);

    return stream;
  }

  async acceptCall(offer: IncomingCallOffer): Promise<MediaStream> {
    this.callbacks.onStateChange('accepted', 'Starting local media...');
    const stream = await this.acquireMediaStream(offer.mediaType);

    this.activeCallId = offer.callId;
    this.localStream = stream;
    this.pendingCandidates = [];

    await this.updateCallSessionStatus(offer.callId, 'accepted');

    const iceServers = await fetchIceServers();
    const pc = this.createPeerConnection(offer.callId, iceServers);
    this.pc = pc;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    await pc.setRemoteDescription(new RTCSessionDescription(offer.sdp));
    await this.flushPendingCandidates();

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    this.callbacks.onStateChange('connecting', 'Connecting audio & video...');
    await this.sendSignal('call-answer', {
      callId: offer.callId,
      from: this.userName,
      sdp: answer,
    });

    return stream;
  }

  async rejectCall(callId: string): Promise<void> {
    await this.updateCallSessionStatus(callId, 'rejected', `Declined by ${this.userName}`);
    await this.sendSignal('call-reject', { callId, from: this.userName });
  }

  async endCall(): Promise<void> {
    this.clearRingTimeout();
    const callId = this.activeCallId;
    this.cleanupPeer();
    if (callId) {
      await this.updateCallSessionStatus(callId, 'ended', `Ended by ${this.userName}`);
      await this.sendSignal('call-hangup', { callId, from: this.userName });
    }
    this.callbacks.onStateChange('idle');
  }

  toggleMute(): boolean {
    if (!this.localStream) return false;
    const audioTracks = this.localStream.getAudioTracks();
    const nextMuted = audioTracks.some((t) => t.enabled);
    audioTracks.forEach((t) => {
      t.enabled = !nextMuted;
    });
    return nextMuted;
  }

  toggleCamera(): boolean {
    if (!this.localStream) return false;
    const videoTracks = this.localStream.getVideoTracks();
    const nextOff = videoTracks.some((t) => t.enabled);
    videoTracks.forEach((t) => {
      t.enabled = !nextOff;
    });
    return nextOff;
  }

  private cleanupPeer(): void {
    this.clearRingTimeout();
    this.activeCallId = null;
    this.pendingCandidates = [];
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this.remoteStream = null;
    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.ontrack = null;
      this.pc.onconnectionstatechange = null;
      this.pc.close();
      this.pc = null;
    }
  }

  destroy(): void {
    this.cleanupPeer();
    supabase.removeChannel(this.channel);
  }
}
