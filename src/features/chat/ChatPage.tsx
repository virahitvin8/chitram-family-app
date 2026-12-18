import { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Send,
  Users,
  Image as ImageIcon,
  Film,
  Reply,
  Smile,
  ArrowLeft,
  Play,
  Tv,
  ExternalLink,
  X,
  Search,
  Mic,
  MicOff,
  Square,
  Phone,
  PhoneOff,
  Video,
  VideoOff,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store/useAppStore';
import {
  FAMILY_GROUP_ID,
  buildDmChannelId,
  fetchAllChatMessages,
  getUnreadCountForChannel,
  markChannelRead,
  registerFamilyUserPresence,
  sendChatMessage,
  toggleChatReaction,
} from '../../services/chatService';
import { fetchRegisteredFamilyUsers } from '../../services/profilePersistenceService';
import { fetchVaultItems } from '../../services/vaultService';
import {
  WebRtcCallClient,
  type CallMediaType,
  type IncomingCallOffer,
} from '../../services/webrtcService';
import { getFamilyColorHex } from '../../app/constants';
import type { ChatMessage, ChatThread, SharedMediaPayload } from '../../types/chat';

const QUICK_EMOJIS = ['❤️', '😂', '🔥', '👍', '🎬', '🙏'];

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatPage() {
  const queryClient = useQueryClient();
  const {
    userName,
    pendingShareToChat,
    clearPendingShare,
    openWatchItem,
    openTvChannel,
  } = useAppStore();

  const [activeChannelId, setActiveChannelId] = useState<string>(FAMILY_GROUP_ID);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [showEmojiFor, setShowEmojiFor] = useState<string | null>(null);
  const [showSharePicker, setShowSharePicker] = useState(false);
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const [incomingCall, setIncomingCall] = useState<IncomingCallOffer | null>(null);
  const [activeCall, setActiveCall] = useState<{
    mediaType: CallMediaType;
    peerLabel: string;
    connected: boolean;
  } | null>(null);
  const [callMuted, setCallMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [callStatusMsg, setCallStatusMsg] = useState('');
  const callClientRef = useRef<WebRtcCallClient | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: messages = [] } = useQuery({
    queryKey: ['chat-messages'],
    queryFn: fetchAllChatMessages,
    refetchInterval: 15000,
  });

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
  });

  const { data: registeredUsers = [] } = useQuery({
    queryKey: ['registered-family-users'],
    queryFn: fetchRegisteredFamilyUsers,
    refetchInterval: 30000,
  });

  useEffect(() => {
    registerFamilyUserPresence(userName);
  }, [userName]);

  // Mark active channel read when opened or new messages arrive
  useEffect(() => {
    markChannelRead(activeChannelId);
  }, [activeChannelId, messages.length]);

  // Auto-open thread if user clicked "Share to Chat" from another screen
  useEffect(() => {
    if (pendingShareToChat) {
      setMobileShowThread(true);
    }
  }, [pendingShareToChat]);

  // Auto-scroll to bottom when messages in active channel change
  const channelMessages = useMemo(
    () => messages.filter((m) => (m.channel_id || FAMILY_GROUP_ID) === activeChannelId),
    [messages, activeChannelId]
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [channelMessages.length, activeChannelId]);

  const members = useMemo(() => {
    const known = [...registeredUsers];
    const extraSenders = new Set(messages.map((m) => m.sender_name).filter(Boolean));
    for (const s of extraSenders) {
      if (!known.some((k) => k.name.toLowerCase() === s.toLowerCase())) {
        known.push({
          name: s,
          avatarEmoji: s[0].toUpperCase(),
          lastSeen: 0,
          isOnline: false,
        });
      }
    }
    return known.filter((m) => m.name.toLowerCase() !== userName.toLowerCase());
  }, [registeredUsers, messages, userName]);

  const threads: ChatThread[] = useMemo(() => {
    const groupMsgs = messages.filter((m) => (m.channel_id || FAMILY_GROUP_ID) === FAMILY_GROUP_ID);
    const groupThread: ChatThread = {
      id: FAMILY_GROUP_ID,
      type: 'group',
      title: 'Family Group',
      subtitle: `${members.length + 1} family members`,
      avatar: '👨‍👩‍👧‍👦',
      lastMessage: groupMsgs[groupMsgs.length - 1],
      unreadCount:
        activeChannelId === FAMILY_GROUP_ID
          ? 0
          : getUnreadCountForChannel(FAMILY_GROUP_ID, messages, userName),
    };

    const dmThreads: ChatThread[] = members.map((member) => {
      const dmId = buildDmChannelId(userName, member.name);
      const dmMsgs = messages.filter((m) => m.channel_id === dmId);
      return {
        id: dmId,
        type: 'dm',
        title: member.name,
        subtitle: member.isOnline
          ? 'Online now'
          : member.surname
          ? `${member.surname} Family`
          : 'Personal Chat',
        avatar: member.avatarEmoji,
        avatarUrl: member.avatarUrl,
        peerName: member.name,
        lastMessage: dmMsgs[dmMsgs.length - 1],
        unreadCount:
          activeChannelId === dmId ? 0 : getUnreadCountForChannel(dmId, messages, userName),
        online: member.isOnline,
      };
    });

    const all = [groupThread, ...dmThreads];
    if (!searchTerm.trim()) return all;
    const q = searchTerm.toLowerCase();
    return all.filter((t) => t.title.toLowerCase().includes(q));
  }, [messages, members, userName, activeChannelId, searchTerm]);

  const activeThread = threads.find((t) => t.id === activeChannelId) || threads[0];

  useEffect(() => {
    const client = new WebRtcCallClient(activeChannelId, userName, {
      onIncomingOffer: (offer) => {
        setIncomingCall(offer);
      },
      onRemoteStream: (stream) => {
        remoteStreamRef.current = stream;
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = stream;
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = stream;
        }
      },
      onCallConnected: () => {
        setActiveCall((prev) => (prev ? { ...prev, connected: true } : prev));
      },
      onCallEnded: (reason) => {
        localStreamRef.current = null;
        remoteStreamRef.current = null;
        setActiveCall(null);
        setIncomingCall(null);
        setCallMuted(false);
        setCameraOff(false);
        if (reason) setCallStatusMsg(reason);
      },
      onError: (msg) => {
        localStreamRef.current = null;
        remoteStreamRef.current = null;
        setActiveCall(null);
        setIncomingCall(null);
        setCallStatusMsg(msg);
      },
    });
    callClientRef.current = client;

    return () => {
      client.destroy();
      callClientRef.current = null;
    };
  }, [activeChannelId, userName]);

  useEffect(() => {
    if (!activeCall) return;
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    if (remoteVideoRef.current && remoteStreamRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
    }
    if (remoteAudioRef.current && remoteStreamRef.current) {
      remoteAudioRef.current.srcObject = remoteStreamRef.current;
    }
  }, [activeCall]);

  const handleStartCall = async (mediaType: CallMediaType) => {
    if (!callClientRef.current) return;
    setCallStatusMsg('');
    try {
      const stream = await callClientRef.current.startCall(mediaType);
      localStreamRef.current = stream;
      setCallMuted(false);
      setCameraOff(false);
      setActiveCall({
        mediaType,
        peerLabel: activeThread?.title || 'Family Call',
        connected: false,
      });
    } catch (err: any) {
      setCallStatusMsg(err?.message || 'Unable to access microphone/camera.');
    }
  };

  const handleAcceptCall = async () => {
    if (!callClientRef.current || !incomingCall) return;
    setCallStatusMsg('');
    try {
      const stream = await callClientRef.current.acceptCall(incomingCall);
      localStreamRef.current = stream;
      setCallMuted(false);
      setCameraOff(false);
      setActiveCall({
        mediaType: incomingCall.mediaType,
        peerLabel: incomingCall.from,
        connected: true,
      });
      setIncomingCall(null);
    } catch (err: any) {
      setCallStatusMsg(err?.message || 'Unable to accept call.');
      setIncomingCall(null);
    }
  };

  const handleDeclineCall = async () => {
    if (!callClientRef.current || !incomingCall) return;
    await callClientRef.current.rejectCall(incomingCall.callId);
    setIncomingCall(null);
  };

  const handleEndCall = async () => {
    await callClientRef.current?.endCall();
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    setActiveCall(null);
    setCallMuted(false);
    setCameraOff(false);
  };

  const handleToggleMute = () => {
    if (!callClientRef.current) return;
    setCallMuted(callClientRef.current.toggleMute());
  };

  const handleToggleCamera = () => {
    if (!callClientRef.current) return;
    setCameraOff(callClientRef.current.toggleCamera());
  };

  const handleSelectThread = (id: string) => {
    setActiveChannelId(id);
    markChannelRead(id);
    setMobileShowThread(true);
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !pendingShareToChat) return;

    await sendChatMessage({
      channelId: activeChannelId,
      senderName: userName,
      message: text.trim() || undefined,
      sharedMedia: pendingShareToChat || undefined,
      replyTo: replyTo?.id,
    });
    setText('');
    setReplyTo(null);
    if (pendingShareToChat) clearPendingShare();
    await queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawUrl = String(ev.target?.result || '');
      if (!rawUrl) return;
      // Compress photo client-side so chat stays fast
      const img = new Image();
      img.onload = async () => {
        const maxW = 960;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        await sendChatMessage({
          channelId: activeChannelId,
          senderName: userName,
          mediaUrl: compressed,
          mediaType: 'image',
        });
        await queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleVoiceNote = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUrl = String(reader.result || '');
          if (dataUrl) {
            await sendChatMessage({
              channelId: activeChannelId,
              senderName: userName,
              mediaUrl: dataUrl,
              mediaType: 'audio',
            });
            await queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setRecording(false);
      setMicError('Microphone permission denied or unavailable.');
      setTimeout(() => setMicError(''), 4000);
    }
  };

  const handleShareMedia = async (payload: SharedMediaPayload) => {
    await sendChatMessage({
      channelId: activeChannelId,
      senderName: userName,
      sharedMedia: payload,
    });
    setShowSharePicker(false);
    await queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
  };

  const handleOpenSharedCard = (shared: SharedMediaPayload) => {
    if (shared.kind === 'media') {
      openWatchItem({
        id: shared.id,
        title: shared.title,
        sourceType: shared.sourceType || 'direct_video',
        sourceUrl: shared.url,
        thumbnailUrl: shared.thumbnailUrl,
        downloadable: shared.sourceType === 'direct_video' || shared.sourceType === 'google_drive',
      });
    } else if (shared.kind === 'tv') {
      openTvChannel({
        id: shared.id,
        name: shared.channelName || shared.title,
        url: shared.url,
        group: shared.category || 'General',
        category: (shared.category as any) || 'General',
        kidSafe: true,
      });
    } else {
      window.open(shared.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleReact = async (msg: ChatMessage, emoji: string) => {
    await toggleChatReaction(msg, emoji, userName);
    setShowEmojiFor(null);
    await queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
  };

  return (
    <div className="h-[calc(100dvh-132px)] md:h-[calc(100dvh-48px)] rounded-3xl bg-[#16161D] border border-[#272733] overflow-hidden flex">
      {/* Left Pane: Group + Personal Chats List */}
      <aside
        className={`w-full md:w-80 lg:w-96 border-r border-[#272733] flex flex-col bg-[#111117] ${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-[#272733] space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-extrabold text-[#F4F4F6]">Family Chat</h1>
            <span className="px-2.5 py-1 rounded-lg bg-[#22C55E]/15 text-[#22C55E] text-xs font-bold">
              {userName}
            </span>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search family chats..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-[#0B0B0F] border border-[#272733] text-sm text-[#F4F4F6] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#272733]/50">
          {threads.map((thread) => {
            const isSelected = thread.id === activeChannelId;
            const lastPreview = thread.lastMessage
              ? thread.lastMessage.shared_media
                ? `🎬 ${thread.lastMessage.shared_media.title}`
                : thread.lastMessage.media_type === 'image'
                ? '📷 Photo'
                : thread.lastMessage.media_type === 'audio'
                ? '🎤 Voice note'
                : thread.lastMessage.message || ''
              : thread.subtitle;

            return (
              <button
                key={thread.id}
                onClick={() => handleSelectThread(thread.id)}
                className={`w-full p-4 flex items-center gap-3.5 text-left transition-colors min-h-[72px] ${
                  isSelected ? 'bg-[#20202A]' : 'hover:bg-[#16161D]'
                }`}
              >
                <div
                  className="relative w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-extrabold flex-shrink-0"
                  style={{
                    backgroundColor:
                      thread.type === 'group'
                        ? '#E5091425'
                        : `${getFamilyColorHex(thread.title)}25`,
                    color:
                      thread.type === 'group' ? '#E50914' : getFamilyColorHex(thread.title),
                  }}
                >
                  {thread.type === 'group' ? (
                    <Users className="w-6 h-6" />
                  ) : thread.avatarUrl ? (
                    <img
                      src={thread.avatarUrl}
                      alt={thread.title}
                      className="w-full h-full object-cover rounded-2xl"
                    />
                  ) : (
                    thread.avatar
                  )}
                  {thread.type === 'dm' && thread.online && (
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 border-[#111117]"
                      aria-label="Online"
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#F4F4F6] truncate">{thread.title}</span>
                    {thread.lastMessage && (
                      <span className="text-[11px] text-[#A1A1AA] flex-shrink-0">
                        {formatTime(thread.lastMessage.timestamp)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-xs text-[#A1A1AA] truncate">{lastPreview}</span>
                    {thread.unreadCount > 0 && (
                      <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#22C55E] text-black text-[11px] font-extrabold flex items-center justify-center">
                        {thread.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Pane: Active Chat Thread */}
      <section
        className={`flex-1 flex flex-col bg-[#0B0B0F] ${
          mobileShowThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {/* Thread Header */}
        <div className="p-4 border-b border-[#272733] bg-[#16161D] flex items-center gap-3">
          <button
            onClick={() => setMobileShowThread(false)}
            className="md:hidden min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] flex items-center justify-center text-white"
            aria-label="Back to chats"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="relative w-11 h-11 rounded-2xl bg-[#20202A] flex items-center justify-center text-lg font-extrabold text-[#F4F4F6]">
            {activeThread?.type === 'group' ? (
              <Users className="w-5 h-5 text-[#E50914]" />
            ) : activeThread?.avatarUrl ? (
              <img
                src={activeThread.avatarUrl}
                alt={activeThread.title}
                className="w-full h-full object-cover rounded-2xl"
              />
            ) : (
              activeThread?.avatar
            )}
            {activeThread?.type === 'dm' && activeThread.online && (
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-[#16161D]"
                aria-label="Online"
              />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-extrabold text-[#F4F4F6] truncate">{activeThread?.title}</h2>
            <p className="text-xs text-[#22C55E]">{activeThread?.subtitle} • Live</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => handleStartCall('audio')}
              disabled={!!activeCall}
              className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#22C55E]/20 text-[#22C55E] disabled:opacity-40 flex items-center justify-center transition-colors"
              aria-label="Audio Call"
              title="Audio Call"
            >
              <Phone className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleStartCall('video')}
              disabled={!!activeCall}
              className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#E50914]/20 text-[#F4F4F6] disabled:opacity-40 flex items-center justify-center transition-colors"
              aria-label="Video Call"
              title="Video Call"
            >
              <Video className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Incoming Call Banner */}
        {incomingCall && !activeCall && (
          <div className="mx-4 mt-3 p-3 rounded-2xl bg-[#16161D] border-2 border-[#22C55E] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#F4F4F6] truncate">
                Incoming {incomingCall.mediaType === 'video' ? 'Video' : 'Audio'} Call from{' '}
                {incomingCall.from}
              </p>
              <p className="text-xs text-[#A1A1AA]">Tap Accept to join</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={handleDeclineCall}
                className="min-w-[48px] min-h-[48px] px-3 rounded-xl bg-[#E50914] text-white text-xs font-bold flex items-center gap-1"
              >
                <PhoneOff className="w-4 h-4" />
                Decline
              </button>
              <button
                onClick={handleAcceptCall}
                className="min-w-[48px] min-h-[48px] px-3 rounded-xl bg-[#22C55E] text-[#052E16] text-xs font-extrabold flex items-center gap-1"
              >
                <Phone className="w-4 h-4" />
                Accept
              </button>
            </div>
          </div>
        )}

        {callStatusMsg && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-[#20202A] text-xs font-semibold text-[#F4F4F6] flex items-center justify-between">
            <span>{callStatusMsg}</span>
            <button onClick={() => setCallStatusMsg('')} className="text-[#A1A1AA] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Messages Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {channelMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#A1A1AA]">
              <p className="text-base font-bold text-[#F4F4F6]">Start the conversation!</p>
              <p className="text-xs mt-1">
                Send a message, share a photo, or share a movie/TV link from FamilyPlayer.
              </p>
            </div>
          ) : (
            channelMessages.map((msg) => {
              const isMine = msg.sender_name.toLowerCase() === userName.toLowerCase();
              const repliedMsg = msg.reply_to
                ? channelMessages.find((m) => m.id === msg.reply_to)
                : null;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`relative max-w-[85%] sm:max-w-[70%] rounded-2xl p-3.5 border ${
                      isMine
                        ? 'bg-[#20202A] border-[#3B82F6]/40 text-[#F4F4F6]'
                        : 'bg-[#16161D] border-[#272733] text-[#F4F4F6]'
                    }`}
                  >
                    {!isMine && activeThread?.type === 'group' && (
                      <p
                        className="text-xs font-extrabold mb-1"
                        style={{ color: getFamilyColorHex(msg.sender_name) }}
                      >
                        {msg.sender_name}
                      </p>
                    )}

                    {repliedMsg && (
                      <div className="mb-2 pl-2.5 border-l-2 border-[#3B82F6] text-xs text-[#A1A1AA] bg-black/30 rounded-r-lg py-1 pr-2">
                        <span className="font-bold">{repliedMsg.sender_name}: </span>
                        {repliedMsg.message || 'Media'}
                      </div>
                    )}

                    {msg.media_url && msg.media_type === 'audio' && (
                      <div className="mb-2">
                        <audio controls src={msg.media_url} className="max-w-full h-10" />
                      </div>
                    )}

                    {msg.media_url && msg.media_type === 'image' && (
                      <button
                        onClick={() => setZoomImage(msg.media_url || null)}
                        className="block mb-2 rounded-xl overflow-hidden"
                      >
                        <img
                          src={msg.media_url}
                          alt="Shared photo"
                          className="max-h-64 rounded-xl object-cover"
                        />
                      </button>
                    )}

                    {msg.shared_media && (
                      <button
                        onClick={() => handleOpenSharedCard(msg.shared_media!)}
                        className="w-full text-left mb-2 rounded-xl bg-[#0B0B0F] border border-[#272733] hover:border-[#E50914] p-3 flex items-center gap-3 transition-colors"
                      >
                        <div className="w-12 h-12 rounded-xl bg-[#E50914]/15 text-[#E50914] flex items-center justify-center flex-shrink-0">
                          {msg.shared_media.kind === 'tv' ? (
                            <Tv className="w-6 h-6 text-[#3B82F6]" />
                          ) : msg.shared_media.kind === 'hub' ? (
                            <ExternalLink className="w-6 h-6 text-[#22C55E]" />
                          ) : (
                            <Play className="w-6 h-6 fill-current" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold text-[#F4F4F6] truncate">
                            {msg.shared_media.title}
                          </p>
                          <p className="text-xs text-[#A1A1AA] truncate">
                            {msg.shared_media.subtitle || 'Tap to open in FamilyPlayer'}
                          </p>
                        </div>
                      </button>
                    )}

                    {msg.message && (
                      <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                        {msg.message}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-3 mt-1.5">
                      <div className="flex items-center gap-1 flex-wrap">
                        {Object.entries(msg.reactions || {}).map(([emoji, users]) => (
                          <button
                            key={emoji}
                            onClick={() => handleReact(msg, emoji)}
                            className="px-2 py-0.5 rounded-full bg-black/40 border border-white/10 text-xs"
                          >
                            {emoji} {users.length}
                          </button>
                        ))}
                      </div>
                      <span className="text-[10px] text-[#A1A1AA]">{formatTime(msg.timestamp)}</span>
                    </div>

                    {/* Quick Reply / React bar */}
                    <div className="flex items-center gap-1 mt-1.5 pt-1.5 border-t border-white/5">
                      <button
                        onClick={() => setReplyTo(msg)}
                        className="text-xs text-[#A1A1AA] hover:text-white flex items-center gap-1 px-2 py-1 rounded-lg"
                      >
                        <Reply className="w-3.5 h-3.5" />
                        Reply
                      </button>
                      <button
                        onClick={() => setShowEmojiFor(showEmojiFor === msg.id ? null : msg.id)}
                        className="text-xs text-[#A1A1AA] hover:text-white flex items-center gap-1 px-2 py-1 rounded-lg"
                      >
                        <Smile className="w-3.5 h-3.5" />
                        React
                      </button>
                    </div>

                    {showEmojiFor === msg.id && (
                      <div className="flex gap-1.5 mt-2 bg-[#0B0B0F] p-1.5 rounded-xl border border-[#272733]">
                        {QUICK_EMOJIS.map((em) => (
                          <button
                            key={em}
                            onClick={() => handleReact(msg, em)}
                            className="w-9 h-9 rounded-lg hover:bg-[#20202A] text-base"
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Mic Error Banner */}
        {micError && (
          <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-[#E50914]/15 border border-[#E50914]/30 text-xs font-bold text-[#E50914]">
            {micError}
          </div>
        )}

        {/* Pending Share Banner */}
        {pendingShareToChat && (
          <div className="mx-4 mb-2 p-3 rounded-2xl bg-[#20202A] border border-[#3B82F6]/40 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#3B82F6]">READY TO SHARE TO CHAT</p>
              <p className="text-sm font-bold text-[#F4F4F6] truncate">{pendingShareToChat.title}</p>
            </div>
            <button
              onClick={clearPendingShare}
              className="w-9 h-9 rounded-xl bg-black/40 text-[#A1A1AA] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Reply Preview */}
        {replyTo && (
          <div className="mx-4 mb-2 p-2.5 rounded-xl bg-[#16161D] border-l-4 border-[#E50914] flex items-center justify-between">
            <div className="min-w-0 text-xs">
              <span className="font-bold text-[#E50914]">Replying to {replyTo.sender_name}: </span>
              <span className="text-[#A1A1AA] truncate">{replyTo.message || 'Media'}</span>
            </div>
            <button onClick={() => setReplyTo(null)} className="text-[#A1A1AA] p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSendText}
          className="p-3 bg-[#16161D] border-t border-[#272733] flex items-center gap-2"
        >
          <label
            className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#A1A1AA] hover:text-white flex items-center justify-center cursor-pointer"
            title="Share Photo"
          >
            <ImageIcon className="w-5 h-5" />
            <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
          </label>

          <button
            type="button"
            onClick={handleToggleVoiceNote}
            className={`min-w-[48px] min-h-[48px] rounded-xl flex items-center justify-center ${
              recording
                ? 'bg-[#E50914] text-white animate-pulse'
                : 'bg-[#20202A] hover:bg-[#2a2a36] text-[#22C55E]'
            }`}
            title={recording ? 'Stop & Send Voice Note' : 'Record Voice Note'}
            aria-label={recording ? 'Stop & Send Voice Note' : 'Record Voice Note'}
          >
            {recording ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setShowSharePicker(true)}
            className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#3B82F6] flex items-center justify-center"
            title="Share Movie or Link from FamilyPlayer"
          >
            <Film className="w-5 h-5" />
          </button>

          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Message family..."
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-sm text-[#F4F4F6] focus:outline-none focus:border-[#E50914]"
          />

          <button
            type="submit"
            className="min-w-[52px] min-h-[48px] px-4 rounded-xl bg-[#E50914] text-white font-bold flex items-center justify-center"
            aria-label="Send message"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </section>

      {/* Share From FamilyPlayer Modal */}
      {showSharePicker && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#16161D] border border-[#272733] p-5 space-y-4 max-h-[80dvh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#F4F4F6]">Share from FamilyPlayer</h3>
              <button
                onClick={() => setShowSharePicker(false)}
                className="w-10 h-10 rounded-xl bg-[#20202A] flex items-center justify-center text-[#A1A1AA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {vaultItems.map((it) => (
                <button
                  key={it.id}
                  onClick={() =>
                    handleShareMedia({
                      kind: 'media',
                      id: it.id,
                      title: it.title,
                      subtitle: it.collection || it.sourceType,
                      url: it.sourceUrl,
                      sourceType: it.sourceType,
                      thumbnailUrl: it.thumbnailUrl,
                    })
                  }
                  className="w-full p-3 rounded-xl bg-[#0B0B0F] border border-[#272733] hover:border-[#E50914] text-left flex items-center gap-3"
                >
                  <Film className="w-5 h-5 text-[#E50914] flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#F4F4F6] truncate">{it.title}</p>
                    <p className="text-xs text-[#A1A1AA] truncate">{it.collection || 'Movie Vault'}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Image Zoom Modal */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
        >
          <img src={zoomImage} alt="Zoomed" className="max-w-full max-h-full rounded-2xl" />
        </div>
      )}

      {/* Active WebRTC Call Overlay */}
      {activeCall && (
        <div className="fixed inset-0 z-50 bg-[#0B0B0F]/95 flex flex-col items-center justify-between p-6">
          <div className="text-center mt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">
              {activeCall.connected ? 'Connected' : 'Calling...'}
            </p>
            <h3 className="text-2xl font-extrabold text-[#F4F4F6] mt-1">
              {activeCall.peerLabel}
            </h3>
          </div>

          <div className="relative w-full max-w-2xl flex-1 my-6 rounded-3xl bg-[#16161D] border border-[#272733] overflow-hidden flex items-center justify-center">
            {activeCall.mediaType === 'video' ? (
              <>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="absolute bottom-4 right-4 w-28 h-40 sm:w-36 sm:h-48 rounded-2xl object-cover border-2 border-[#272733] bg-black"
                />
              </>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div className="w-24 h-24 rounded-full bg-[#22C55E]/20 border-2 border-[#22C55E] flex items-center justify-center text-3xl font-extrabold text-[#22C55E]">
                  {activeCall.peerLabel[0]?.toUpperCase() || 'F'}
                </div>
                <p className="text-sm text-[#A1A1AA]">
                  {activeCall.connected ? 'Audio Call Active' : 'Ringing...'}
                </p>
                <audio ref={remoteAudioRef} autoPlay />
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={handleToggleMute}
              className={`min-w-[56px] min-h-[56px] rounded-full flex items-center justify-center transition-colors ${
                callMuted ? 'bg-[#E50914] text-white' : 'bg-[#20202A] text-[#F4F4F6]'
              }`}
              aria-label={callMuted ? 'Unmute Mic' : 'Mute Mic'}
            >
              {callMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            {activeCall.mediaType === 'video' && (
              <button
                onClick={handleToggleCamera}
                className={`min-w-[56px] min-h-[56px] rounded-full flex items-center justify-center transition-colors ${
                  cameraOff ? 'bg-[#E50914] text-white' : 'bg-[#20202A] text-[#F4F4F6]'
                }`}
                aria-label={cameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
              >
                {cameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </button>
            )}

            <button
              onClick={handleEndCall}
              className="min-w-[56px] min-h-[56px] px-6 rounded-full bg-[#E50914] text-white font-bold flex items-center gap-2"
              aria-label="End Call"
            >
              <PhoneOff className="w-6 h-6" />
              <span>End</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
