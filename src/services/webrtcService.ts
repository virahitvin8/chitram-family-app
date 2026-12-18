import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type CallMediaType = 'audio' | 'video';

export interface IncomingCallOffer {
  callId: string;
  from: string;
  mediaType: CallMediaType;
  sdp: RTCSessionDescriptionInit;
}

export interface WebRtcCallCallbacks {
  onIncomingOffer: (offer: IncomingCallOffer) => void;
  onRemoteStream: (stream: MediaStream) => void;
  onCallConnected: () => void;
  onCallEnded: (reason?: string) => void;
  onError: (message: string) => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export class WebRtcCallClient {
  private channel: RealtimeChannel;
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private activeCallId: string | null = null;
  private pendingCandidates: RTCIceCandidateInit[] = [];
  private userName: string;
  private callbacks: WebRtcCallCallbacks;

  constructor(channelId: string, userName: string, callbacks: WebRtcCallCallbacks) {
    this.userName = userName;
    this.callbacks = callbacks;

    this.channel = supabase
      .channel(`fp_call_${channelId}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'call-offer' }, ({ payload }) => {
        if (!payload || payload.from === this.userName) return;
        if (this.activeCallId) {
          // Busy: auto-reject incoming offer if already in a call
          this.sendSignal('call-reject', { callId: payload.callId, from: this.userName });
          return;
        }
        this.callbacks.onIncomingOffer(payload as IncomingCallOffer);
      })
      .on('broadcast', { event: 'call-answer' }, async ({ payload }) => {
        if (!payload || payload.callId !== this.activeCallId || !this.pc) return;
        try {
          await this.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          await this.flushPendingCandidates();
          this.callbacks.onCallConnected();
        } catch {
          this.callbacks.onError('Failed to connect call.');
          this.cleanupPeer();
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
      .on('broadcast', { event: 'call-hangup' }, ({ payload }) => {
        if (!payload || payload.callId !== this.activeCallId) return;
        this.cleanupPeer();
        this.callbacks.onCallEnded('Call ended');
      })
      .on('broadcast', { event: 'call-reject' }, ({ payload }) => {
        if (!payload || payload.callId !== this.activeCallId) return;
        this.cleanupPeer();
        this.callbacks.onCallEnded('Call declined');
      })
      .subscribe();
  }

  private async sendSignal(event: string, payload: Record<string, unknown>): Promise<void> {
    try {
      await this.channel.send({
        type: 'broadcast',
        event,
        payload,
      });
    } catch {}
  }

  private createPeerConnection(callId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const remote = new MediaStream();
    this.remoteStream = remote;

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        this.sendSignal('ice-candidate', {
          callId,
          from: this.userName,
          candidate: e.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (e) => {
      e.streams[0]?.getTracks().forEach((track) => {
        if (!remote.getTracks().some((t) => t.id === track.id)) {
          remote.addTrack(track);
        }
      });
      if (e.track && !remote.getTracks().some((t) => t.id === e.track.id)) {
        remote.addTrack(e.track);
      }
      this.callbacks.onRemoteStream(remote);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        this.callbacks.onCallConnected();
      } else if (
        pc.connectionState === 'failed' ||
        pc.connectionState === 'disconnected' ||
        pc.connectionState === 'closed'
      ) {
        if (this.activeCallId === callId) {
          this.cleanupPeer();
          this.callbacks.onCallEnded('Connection closed');
        }
      }
    };

    return pc;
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

  async startCall(mediaType: CallMediaType): Promise<MediaStream> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera/microphone not supported in this browser.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: mediaType === 'video',
    });

    const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.activeCallId = callId;
    this.localStream = stream;
    this.pendingCandidates = [];

    const pc = this.createPeerConnection(callId);
    this.pc = pc;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    await this.sendSignal('call-offer', {
      callId,
      from: this.userName,
      mediaType,
      sdp: offer,
    });

    return stream;
  }

  async acceptCall(offer: IncomingCallOffer): Promise<MediaStream> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera/microphone not supported in this browser.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: offer.mediaType === 'video',
    });

    this.activeCallId = offer.callId;
    this.localStream = stream;
    this.pendingCandidates = [];

    const pc = this.createPeerConnection(offer.callId);
    this.pc = pc;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    await pc.setRemoteDescription(new RTCSessionDescription(offer.sdp));
    await this.flushPendingCandidates();

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    await this.sendSignal('call-answer', {
      callId: offer.callId,
      from: this.userName,
      sdp: answer,
    });

    this.callbacks.onCallConnected();
    return stream;
  }

  async rejectCall(callId: string): Promise<void> {
    await this.sendSignal('call-reject', { callId, from: this.userName });
  }

  async endCall(): Promise<void> {
    const callId = this.activeCallId;
    this.cleanupPeer();
    if (callId) {
      await this.sendSignal('call-hangup', { callId, from: this.userName });
    }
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
