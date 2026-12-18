import { useState } from 'react';
import { Download, Trash2, ExternalLink, HardDrive } from 'lucide-react';
import {
  getDownloadedEntries,
  removeDownloadedEntry,
  type DownloadedEntry,
} from '../../services/downloadService';

export default function DownloadsPage() {
  const [entries, setEntries] = useState<DownloadedEntry[]>(getDownloadedEntries);

  const handleRemove = (id: string) => {
    removeDownloadedEntry(id);
    setEntries(getDownloadedEntries());
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#F4F4F6] flex items-center gap-2.5">
          <Download className="w-7 h-7 text-[#22C55E]" />
          Offline Downloads
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-1">
          Direct Family Vault files & Google Drive downloads saved on your device.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-10 text-center space-y-2">
          <HardDrive className="w-10 h-10 text-[#A1A1AA] mx-auto" />
          <p className="text-lg font-bold text-[#F4F4F6]">No downloads yet</p>
          <p className="text-sm text-[#A1A1AA]">
            Open any direct video or Google Drive movie in Family Vault and tap Download.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <h3 className="font-bold text-[#F4F4F6] truncate">{entry.title}</h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  {entry.fileName} • {entry.location === 'device' ? 'Saved to Device' : 'Browser Download'}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <a
                  href={entry.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] text-[#3B82F6] flex items-center justify-center"
                  aria-label="Open file"
                >
                  <ExternalLink className="w-5 h-5" />
                </a>
                <button
                  onClick={() => handleRemove(entry.id)}
                  className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] text-[#A1A1AA] hover:text-[#E50914] flex items-center justify-center"
                  aria-label="Remove entry"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
