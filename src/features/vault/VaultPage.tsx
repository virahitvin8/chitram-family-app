import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, KeyRound, Copy, Check, X, Film } from 'lucide-react';
import {
  fetchVaultItems,
  addVaultItem,
  deleteVaultItem,
  getActiveRoomCode,
  setActiveRoomCode,
} from '../../services/vaultService';
import { normalizeMediaLink } from '../../services/linkNormalizer';
import { useAppStore } from '../../store/useAppStore';
import VideoCard from '../../components/cards/VideoCard';

const COLLECTIONS = ['All', 'Movies', 'Family', 'Cartoons', 'Learning', 'Telugu'];

export default function VaultPage() {
  const queryClient = useQueryClient();
  const { userName, openWatchItem, shareToChat } = useAppStore();
  const [collection, setCollection] = useState('All');
  const [roomCode, setRoomCode] = useState(getActiveRoomCode);
  const [copied, setCopied] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  // Add Link Form
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [itemCollection, setItemCollection] = useState('Movies');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
  });

  const filtered =
    collection === 'All'
      ? items
      : items.filter((it) => (it.collection || 'Movies').toLowerCase() === collection.toLowerCase());

  let previewBadge: { label: string; downloadable: boolean; note?: string } | null = null;
  if (url.trim()) {
    try {
      const n = normalizeMediaLink(url.trim());
      previewBadge = {
        label: n.sourceType.replace('_', ' ').toUpperCase(),
        downloadable: n.downloadable,
        note: n.note,
      };
    } catch {
      previewBadge = null;
    }
  }

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!url.trim()) {
      setFormError('Please paste a valid http/https video, Drive, or YouTube link.');
      return;
    }
    try {
      setSaving(true);
      await addVaultItem({
        title: title.trim() || 'Family Video',
        url: url.trim(),
        collection: itemCollection,
        notes: notes.trim() || undefined,
        addedBy: userName,
      });
      await queryClient.invalidateQueries({ queryKey: ['vault-items'] });
      setTitle('');
      setUrl('');
      setNotes('');
      setShowAdd(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Invalid link');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteVaultItem(id);
    await queryClient.invalidateQueries({ queryKey: ['vault-items'] });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Family Room Code */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#F4F4F6] flex items-center gap-2.5">
            <Film className="w-7 h-7 text-[#E50914]" />
            Family Movie Vault
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Shared direct links, Google Drive movies, HLS streams, and YouTube bookmarks.
          </p>
        </div>

        <button
          onClick={() => setShowAdd(true)}
          className="min-h-[56px] px-5 py-3 rounded-2xl bg-[#E50914] hover:bg-[#c80812] text-white font-bold flex items-center gap-2 shadow-lg"
        >
          <Plus className="w-5 h-5" />
          Add Movie / Link
        </button>
      </div>

      {/* Family Room Invite Code Bar */}
      <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#20202A] flex items-center justify-center text-[#F59E0B]">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#A1A1AA] font-semibold">FAMILY ROOM INVITE CODE</p>
            <input
              value={roomCode}
              onChange={(e) => {
                setRoomCode(e.target.value.toUpperCase());
                setActiveRoomCode(e.target.value);
              }}
              className="bg-transparent text-base font-extrabold text-[#F4F4F6] tracking-wider focus:outline-none uppercase w-44"
            />
          </div>
        </div>
        <button
          onClick={handleCopyCode}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#F4F4F6] text-sm font-semibold flex items-center gap-2"
        >
          {copied ? <Check className="w-4 h-4 text-[#22C55E]" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied!' : 'Copy Invite'}
        </button>
      </div>

      {/* Collection Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {COLLECTIONS.map((col) => (
          <button
            key={col}
            onClick={() => setCollection(col)}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
              collection === col
                ? 'bg-[#E50914] text-white'
                : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733] hover:text-white'
            }`}
          >
            {col}
          </button>
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-2xl bg-[#16161D] animate-pulse border border-[#272733]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-10 text-center space-y-3">
          <p className="text-lg font-bold text-[#F4F4F6]">No items in this collection yet</p>
          <p className="text-sm text-[#A1A1AA]">
            Tap “Add Movie / Link” to share an MP4, MKV, HLS, Google Drive, or YouTube link.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="relative group">
              <VideoCard
                item={item}
                onPlay={openWatchItem}
                onShare={(it) =>
                  shareToChat({
                    kind: 'media',
                    id: it.id,
                    title: it.title,
                    subtitle: it.collection || it.sourceType,
                    url: it.sourceUrl,
                    sourceType: it.sourceType,
                    thumbnailUrl: it.thumbnailUrl,
                  })
                }
              />
              <button
                onClick={() => handleDelete(item.id)}
                className="absolute top-2.5 right-14 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity w-12 h-12 rounded-xl bg-black/75 text-[#A1A1AA] hover:text-[#E50914] flex items-center justify-center"
                title="Remove from Vault"
                aria-label="Remove from Vault"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add Link Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#16161D] border border-[#272733] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#F4F4F6]">Add to Family Vault</h2>
              <button
                onClick={() => setShowAdd(false)}
                className="w-12 h-12 rounded-xl bg-[#20202A] flex items-center justify-center text-[#A1A1AA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#A1A1AA] uppercase">Video / Movie URL</label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://drive.google.com/... or .mp4 / .m3u8 / YouTube URL"
                  className="mt-1.5 w-full min-h-[52px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm focus:outline-none focus:border-[#E50914]"
                />
                {previewBadge && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#20202A] text-xs font-bold text-[#3B82F6]">
                      Detected: {previewBadge.label}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        previewBadge.downloadable
                          ? 'bg-[#22C55E]/15 text-[#22C55E]'
                          : 'bg-[#272733] text-[#A1A1AA]'
                      }`}
                    >
                      {previewBadge.downloadable ? 'Downloadable' : 'Stream Only'}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-[#A1A1AA] uppercase">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Family Trip 2026 or Classic Telugu Movie"
                  className="mt-1.5 w-full min-h-[52px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm focus:outline-none focus:border-[#E50914]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#A1A1AA] uppercase">Collection</label>
                <select
                  value={itemCollection}
                  onChange={(e) => setItemCollection(e.target.value)}
                  className="mt-1.5 w-full min-h-[52px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm"
                >
                  {COLLECTIONS.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#A1A1AA] uppercase">Notes (optional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional description"
                  className="mt-1.5 w-full min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm"
                />
              </div>

              {formError && <p className="text-sm text-[#E50914]">{formError}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 min-h-[52px] rounded-xl bg-[#20202A] text-[#F4F4F6] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[52px] rounded-xl bg-[#E50914] text-white font-bold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save to Vault'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
