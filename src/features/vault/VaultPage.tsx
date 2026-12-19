import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Lock, Users, X, Film, Upload, Loader2 } from 'lucide-react';
import {
  fetchVaultItems,
  addVaultItem,
  deleteVaultItem,
  uploadVaultVideoFile,
} from '../../services/vaultService';
import { normalizeMediaLink } from '../../services/linkNormalizer';
import { useAppStore } from '../../store/useAppStore';
import VideoCard from '../../components/cards/VideoCard';
import JumpingLogoLoader from '../../components/layout/JumpingLogoLoader';
import WavePanel from '../../components/layout/WavePanel';

const COLLECTIONS = ['All', 'Movies', 'Family', 'Cartoons', 'Learning', 'Telugu'];

export default function VaultPage() {
  const queryClient = useQueryClient();
  const { userName, activeRoomId, activeRoomName, openWatchItem, shareToChat } = useAppStore();
  const [scopeTab, setScopeTab] = useState<'all' | 'family' | 'private'>('all');
  const [collection, setCollection] = useState('All');
  const [showAdd, setShowAdd] = useState(false);

  // Add Link Form
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [itemCollection, setItemCollection] = useState('Movies');
  const [visibility, setVisibility] = useState<'family' | 'private'>('family');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [formError, setFormError] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['vault-items', activeRoomId],
    queryFn: fetchVaultItems,
  });

  const filtered = items.filter((it) => {
    const scopeOk =
      scopeTab === 'all' || (it.visibility || 'family') === scopeTab;
    const colOk =
      collection === 'All' || (it.collection || 'Movies').toLowerCase() === collection.toLowerCase();
    return scopeOk && colOk;
  });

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

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!url.trim()) {
      setFormError('Please paste a valid http/https video, Drive, HLS, or YouTube link.');
      return;
    }
    try {
      setSaving(true);
      await addVaultItem({
        title: title.trim() || 'Family Video',
        url: url.trim(),
        collection: itemCollection,
        visibility,
        notes: notes.trim() || undefined,
        addedBy: userName,
      });
      await queryClient.invalidateQueries({ queryKey: ['vault-items', activeRoomId] });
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
    await queryClient.invalidateQueries({ queryKey: ['vault-items', activeRoomId] });
  };

  const handleLocalFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    setUploadingFile(true);
    try {
      const publicUrl = await uploadVaultVideoFile(file, activeRoomId || undefined);
      setUrl(publicUrl);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ''));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to upload local video file.');
    } finally {
      setUploadingFile(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
              <Film className="w-7 h-7 text-[#fbbf24]" />
              Movies &amp; Family Vault
            </h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              Scoped to {activeRoomName || 'your family'} • My Private Vault stays visible only to you.
            </p>
          </div>

          <button
            onClick={() => setShowAdd(true)}
            className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#F59E0B] text-[#052e16] font-extrabold flex items-center gap-2 shadow-lg"
          >
            <Plus className="w-5 h-5" />
            Add Movie / Media
          </button>
        </div>
      </WavePanel>

      {/* Scope Switcher: All | Family Shared | My Private Vault */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setScopeTab('all')}
          className={`min-h-[48px] px-4 rounded-xl text-sm font-extrabold border ${
            scopeTab === 'all'
              ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
              : 'bg-[#103624] text-[#cbead5] border-[#3f7e52]'
          }`}
        >
          All Vault ({items.length})
        </button>
        <button
          onClick={() => setScopeTab('family')}
          className={`min-h-[48px] px-4 rounded-xl text-sm font-extrabold flex items-center gap-1.5 border ${
            scopeTab === 'family'
              ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
              : 'bg-[#103624] text-[#cbead5] border-[#3f7e52]'
          }`}
        >
          <Users className="w-4 h-4" />
          Family Shared
        </button>
        <button
          onClick={() => setScopeTab('private')}
          className={`min-h-[48px] px-4 rounded-xl text-sm font-extrabold flex items-center gap-1.5 border ${
            scopeTab === 'private'
              ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
              : 'bg-[#103624] text-[#cbead5] border-[#3f7e52]'
          }`}
        >
          <Lock className="w-4 h-4" />
          My Private Vault
        </button>
      </div>

      {/* Collection Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {COLLECTIONS.map((col) => (
          <button
            key={col}
            onClick={() => setCollection(col)}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border ${
              collection === col
                ? 'bg-[#4ade80] text-[#052e16] border-[#22c55e]'
                : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            {col}
          </button>
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <JumpingLogoLoader label="Loading Vault..." />
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl fp-glass-green p-10 text-center space-y-3">
          <p className="text-lg font-bold text-[#F8FAFC]">No items in this section yet</p>
          <p className="text-sm text-[#cbead5]">
            Tap “Add Movie / Media” to save an MP4, MKV, HLS, Google Drive, or YouTube link.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="relative group">
              <VideoCard
                item={item}
                onPlay={openWatchItem}
                onShare={
                  item.visibility === 'private'
                    ? undefined
                    : (it) =>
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
              {item.visibility === 'private' && (
                <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#0c291b]/90 border border-[#fbbf24]/50 text-[#fbbf24] text-[10px] font-extrabold flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Private
                </span>
              )}
              <button
                onClick={() => handleDelete(item.id)}
                className="absolute top-2.5 right-14 opacity-80 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity w-11 h-11 rounded-xl bg-black/75 text-[#cbead5] hover:text-[#fb7185] flex items-center justify-center"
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
          <div className="w-full max-w-lg rounded-3xl fp-glass-green p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#F8FAFC]">Add to Vault</h2>
              <button
                onClick={() => setShowAdd(false)}
                className="w-11 h-11 rounded-xl bg-[#0c291b] flex items-center justify-center text-[#cbead5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#cbead5] uppercase">Visibility</label>
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  <button
                    type="button"
                    onClick={() => setVisibility('family')}
                    className={`min-h-[48px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border ${
                      visibility === 'family'
                        ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                        : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
                    }`}
                  >
                    <Users className="w-4 h-4" /> Family Shared
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('private')}
                    className={`min-h-[48px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border ${
                      visibility === 'private'
                        ? 'bg-[#F59E0B] text-[#052e16] border-[#fbbf24]'
                        : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
                    }`}
                  >
                    <Lock className="w-4 h-4" /> My Private Vault
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[#0c291b] border border-dashed border-[#4ade80]/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#4ade80]">
                    Option 1: Upload Video from Phone / PC
                  </span>
                  <label className="min-h-[40px] px-3.5 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer">
                    {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploadingFile ? 'Uploading...' : 'Choose Video'}
                    <input
                      type="file"
                      accept="video/*"
                      disabled={uploadingFile}
                      onChange={handleLocalFilePick}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-[#cbead5]">
                  Picks an MP4/MOV/WebM file from your device and uploads it so everyone in your family room can watch &amp; download it.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-[#cbead5] uppercase">
                  Option 2: Paste Video / Movie URL
                </label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://drive.google.com/... or .mp4 / .m3u8 / YouTube URL"
                  className="mt-1.5 w-full min-h-[50px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#F8FAFC] text-sm focus:outline-none focus:border-[#4ade80]"
                />
                {previewBadge && (
                  <div className="mt-2 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#164730] text-xs font-bold text-[#38bdf8]">
                        Detected: {previewBadge.label}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#164730] text-xs font-bold text-[#4ade80]">
                        {previewBadge.downloadable ? 'Downloadable' : 'Stream Only'}
                      </span>
                    </div>
                    {previewBadge.note && (
                      <p className="text-[11px] text-[#fbbf24]">{previewBadge.note}</p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-[#cbead5] uppercase">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. ENE REPEAT or Family Trip"
                  className="mt-1.5 w-full min-h-[50px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#F8FAFC] text-sm focus:outline-none focus:border-[#4ade80]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#cbead5] uppercase">Collection</label>
                <select
                  value={itemCollection}
                  onChange={(e) => setItemCollection(e.target.value)}
                  className="mt-1.5 w-full min-h-[50px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#F8FAFC] text-sm"
                >
                  {COLLECTIONS.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#cbead5] uppercase">Notes (optional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional description"
                  className="mt-1.5 w-full min-h-[48px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#F8FAFC] text-sm"
                />
              </div>

              {formError && <p className="text-sm text-[#fb7185]">{formError}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 min-h-[50px] rounded-xl bg-[#0c291b] text-[#F8FAFC] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[50px] rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold disabled:opacity-50"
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
