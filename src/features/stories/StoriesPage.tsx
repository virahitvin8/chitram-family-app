import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Camera,
  Clapperboard,
  Clock,
  ImagePlus,
  Mic,
  Share2,
  Square,
  Trash2,
  Video,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { createFamilyRoom } from '../../services/familyRoomService';
import {
  deleteFamilyStory,
  fetchFamilyStories,
  formatRemainingDays,
  uploadFamilyStory,
  type FamilyStory,
} from '../../services/storyService';
import WavePanel from '../../components/layout/WavePanel';
import JumpingLogoLoader from '../../components/layout/JumpingLogoLoader';

export default function StoriesPage() {
  const qc = useQueryClient();
  const { userName, userId, activeRoomId, activeRoomName, setActiveRoom, shareToChat } = useAppStore();
  const [creatingRoom, setCreatingRoom] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);

  const [caption, setCaption] = useState('');
  const [maxDuration, setMaxDuration] = useState<30 | 60>(30);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [error, setError] = useState('');

  const { data: stories = [], isLoading } = useQuery({
    queryKey: ['family-stories', activeRoomId],
    queryFn: () => fetchFamilyStories(activeRoomId),
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploading(true);
    setUploadPct(5);
    try {
      await uploadFamilyStory({
        file,
        fileName: file.name,
        mediaType: 'image',
        caption,
        authorName: userName || 'Family Member',
        onProgress: setUploadPct,
      });
      setCaption('');
      await qc.invalidateQueries({ queryKey: ['family-stories', activeRoomId] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo story upload failed.');
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');

    const objectUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';

    probe.onloadedmetadata = async () => {
      const duration = probe.duration || 0;
      URL.revokeObjectURL(objectUrl);
      if (duration > maxDuration + 1.5) {
        setError(`Selected clip is ${Math.round(duration)}s; limit is ${maxDuration}s.`);
        return;
      }
      setUploading(true);
      setUploadPct(5);
      try {
        await uploadFamilyStory({
          file,
          fileName: file.name,
          mediaType: 'video',
          caption,
          durationSeconds: Math.round(duration),
          authorName: userName || 'Family Member',
          onProgress: setUploadPct,
        });
        setCaption('');
        await qc.invalidateQueries({ queryKey: ['family-stories', activeRoomId] });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Video story upload failed.');
      } finally {
        setUploading(false);
        setUploadPct(0);
      }
    };
    probe.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError('Unable to read video metadata.');
    };
    probe.src = objectUrl;
  };

  const handleToggleVoiceStory = async () => {
    setError('');
    if (recordingVoice && voiceRecorderRef.current) {
      voiceRecorderRef.current.stop();
      setRecordingVoice(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      voiceChunksRef.current = [];
      const started = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(voiceChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 500) return;
        setUploading(true);
        try {
          await uploadFamilyStory({
            file: blob,
            fileName: `voice_${Date.now()}.webm`,
            mediaType: 'audio',
            caption: caption || 'Voice story note',
            durationSeconds: Math.max(1, Math.round((Date.now() - started) / 1000)),
            authorName: userName || 'Family Member',
            onProgress: setUploadPct,
          });
          setCaption('');
          await qc.invalidateQueries({ queryKey: ['family-stories', activeRoomId] });
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Voice upload failed.');
        } finally {
          setUploading(false);
          setUploadPct(0);
        }
      };
      voiceRecorderRef.current = recorder;
      recorder.start();
      setRecordingVoice(true);
    } catch {
      setError('Microphone permission denied.');
    }
  };

  const handleDelete = async (story: FamilyStory) => {
    await deleteFamilyStory(story);
    await qc.invalidateQueries({ queryKey: ['family-stories', activeRoomId] });
  };

  return (
    <div className="space-y-6 pb-8">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
              <Clapperboard className="w-7 h-7 text-[#fbbf24]" />
              Family Stories (7-Day Scroll)
            </h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              Private to {activeRoomName || 'your family room'} • Auto-expires cleanly after 7 days to keep phones fast.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-[#0c291b]/80 p-1 rounded-xl border border-[#4ade80]/30">
            {([30, 60] as const).map((sec) => (
              <button
                key={sec}
                onClick={() => setMaxDuration(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${
                  maxDuration === sec
                    ? 'bg-[#22C55E] text-[#052e16]'
                    : 'text-[#cbead5]'
                }`}
              >
                {sec}s Clip Limit
              </button>
            ))}
          </div>
        </div>
      </WavePanel>

      {/* Story Composer */}
      {(!activeRoomId || activeRoomId.startsWith('local_')) && (
        <section className="rounded-2xl bg-[#071e30] border border-[#fbbf24] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#bae6fd]">
            <strong className="text-[#fbbf24]">One-Tap Family Room Setup:</strong> Create your synced family room first so your 7-day photos &amp; clips sync with everyone.
          </div>
          <button
            type="button"
            disabled={creatingRoom}
            onClick={async () => {
              setCreatingRoom(true);
              setError('');
              try {
                const room = await createFamilyRoom({
                  roomName: `${userName || 'My'} Family`,
                  displayName: userName || 'Family Owner',
                });
                setActiveRoom(room);
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Unable to create room.');
              } finally {
                setCreatingRoom(false);
              }
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#22C55E] text-white text-xs font-extrabold"
          >
            {creatingRoom ? 'Creating...' : 'Create Family Room Now'}
          </button>
        </section>
      )}
      <section className="rounded-2xl fp-glass-green p-4 sm:p-5 space-y-3">
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Add a quick caption or family memory note..."
          className="w-full min-h-[48px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-sm text-white focus:outline-none focus:border-[#4ade80]"
        />

        <div className="flex flex-wrap gap-2.5">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            capture="user"
            onChange={handleVideoUpload}
            className="hidden"
          />

          <button
            onClick={() => photoInputRef.current?.click()}
            disabled={uploading}
            className="min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs flex items-center gap-1.5"
          >
            <ImagePlus className="w-4 h-4" />
            Photo Snapshot
          </button>

          <button
            onClick={() => videoInputRef.current?.click()}
            disabled={uploading}
            className="min-h-[48px] px-4 rounded-xl bg-[#3B82F6] text-white font-extrabold text-xs flex items-center gap-1.5"
          >
            <Video className="w-4 h-4" />
            {maxDuration}s Video / Selfie
          </button>

          <button
            onClick={handleToggleVoiceStory}
            disabled={uploading}
            className={`min-h-[48px] px-4 rounded-xl font-extrabold text-xs flex items-center gap-1.5 ${
              recordingVoice
                ? 'fp-danger bg-[#e11d48] text-white animate-pulse'
                : 'bg-[#F59E0B] text-[#052e16]'
            }`}
          >
            {recordingVoice ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {recordingVoice ? 'Stop Voice Story' : 'Voice Story Note'}
          </button>
        </div>

        {uploading && (
          <div className="space-y-1">
            <div className="h-2.5 rounded-full bg-[#0c291b] overflow-hidden">
              <div
                className="h-full bg-[#4ade80] transition-all"
                style={{ width: `${uploadPct}%` }}
              />
            </div>
            <p className="text-[11px] font-bold text-[#86efac]">Uploading story ({uploadPct}%)...</p>
          </div>
        )}

        {error && <p className="text-xs font-bold text-[#fb7185]">{error}</p>}
      </section>

      {/* Stories Scroll Feed */}
      {isLoading ? (
        <JumpingLogoLoader label="Loading 7-Day Family Stories..." />
      ) : stories.length === 0 ? (
        <div className="rounded-3xl fp-glass-green p-10 text-center space-y-2">
          <Camera className="w-10 h-10 text-[#4ade80] mx-auto" />
          <h2 className="text-lg font-extrabold text-[#F8FAFC]">No active stories yet</h2>
          <p className="text-sm text-[#cbead5]">
            Post a family snapshot, 30s/60s selfie reel, or voice note above. Every story auto-clears after 7 days.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stories.map((st) => (
            <article key={st.id} className="rounded-2xl fp-glass-green overflow-hidden flex flex-col">
              <div className="p-3.5 flex items-center justify-between border-b border-[#3f7e52]/60">
                <div>
                  <p className="text-sm font-extrabold text-[#F8FAFC]">{st.author_name}</p>
                  <p className="text-[11px] text-[#86efac] flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatRemainingDays(st.expires_at)}
                    {st.duration_seconds ? ` • ${st.duration_seconds}s` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {st.signedUrl && (
                    <button
                      onClick={() =>
                        shareToChat({
                          kind: 'media',
                          id: st.id,
                          title: st.caption || `${st.author_name}'s Story`,
                          subtitle: '7-Day Family Story',
                          url: st.signedUrl!,
                          sourceType: 'direct_video',
                        })
                      }
                      className="w-10 h-10 rounded-xl bg-[#0c291b] text-[#38bdf8] flex items-center justify-center"
                      aria-label="Share story to chat"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  )}
                  {(st.owner_id === userId || st.owner_id === 'local-user') && (
                    <button
                      onClick={() => handleDelete(st)}
                      className="w-10 h-10 rounded-xl bg-[#0c291b] text-[#fb7185] flex items-center justify-center"
                      aria-label="Delete story"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {st.media_type === 'image' && st.signedUrl && (
                <img
                  src={st.signedUrl}
                  alt={st.caption || 'Family Story'}
                  className="w-full h-64 object-cover bg-black"
                />
              )}
              {st.media_type === 'video' && st.signedUrl && (
                <video
                  src={st.signedUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-64 object-contain bg-black"
                />
              )}
              {st.media_type === 'audio' && st.signedUrl && (
                <div className="p-6 bg-[#0c291b]/70 flex flex-col items-center justify-center gap-3">
                  <Mic className="w-8 h-8 text-[#fbbf24]" />
                  <audio src={st.signedUrl} controls className="w-full" />
                </div>
              )}

              {st.caption && (
                <p className="p-3.5 text-xs font-semibold text-[#cbead5]">{st.caption}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
