import { useState, useRef, useCallback } from "react";
import { Upload, X, Check, Music2, Type, Loader2, Play } from "lucide-react";
import { useLang } from "../hooks";
import { uid, REEL_FILTERS, REEL_TEMPLATES } from "../constants";
import { supabase } from "../../lib/supabase";
import type { Reel, User } from "../types";

interface ReelUploaderProps {
  user: User;
  onUpload: (reel: Reel) => void;
  onClose: () => void;
}

export default function ReelUploader({ user, onUpload, onClose }: ReelUploaderProps) {
  const { t } = useLang();
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [songName, setSongName] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("none");
  const [selectedTemplate, setSelectedTemplate] = useState("none");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [step, setStep] = useState<"select" | "edit" | "posting">("select");
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      alert("Video must be under 50MB");
      return;
    }

    const url = URL.createObjectURL(file);
    const tempVideo = document.createElement("video");
    tempVideo.preload = "metadata";
    tempVideo.onloadedmetadata = () => {
      if (tempVideo.duration > 65) {
        alert("Video must be 60 seconds or shorter");
        URL.revokeObjectURL(url);
        return;
      }
      setVideoFile(file);
      setVideoPreview(url);
      setStep("edit");
    };
    tempVideo.src = url;
  }, []);

  const compressAndUpload = useCallback(async () => {
    if (!videoFile || !videoPreview) return;
    setStep("posting");
    setUploading(true);
    setUploadProgress("Uploading video to storage...");

    try {
      // 1. Generate unique file paths
      const fileExt = videoFile.name.split(".").pop();
      const uniqueId = uid();
      const videoPath = `reels/${uniqueId}.${fileExt}`;
      const thumbPath = `thumbnails/${uniqueId}.webp`;

      // 2. Upload video file to Supabase Storage
      const { error: videoError } = await supabase.storage
        .from("reels")
        .upload(videoPath, videoFile, {
          cacheControl: "3600",
          upsert: false,
        });

      if (videoError) {
        console.error("Storage upload failed:", videoError);
        alert("Upload failed. Make sure you have created a public storage bucket named 'reels' inside your Supabase dashboard.");
        setStep("edit");
        setUploading(false);
        return;
      }

      // Get public URL for video
      const { data: { publicUrl: videoUrl } } = supabase.storage
        .from("reels")
        .getPublicUrl(videoPath);

      setUploadProgress("Generating thumbnail...");

      // 3. Generate and upload thumbnail
      let thumbnailUrl: string | null = null;
      try {
        const video = document.createElement("video");
        video.preload = "metadata";
        video.src = videoPreview;
        
        await new Promise<void>((resolve, reject) => {
          video.onloadeddata = () => {
            video.currentTime = 0.5;
            video.onseeked = async () => {
              try {
                const canvas = document.createElement("canvas");
                canvas.width = 360;
                canvas.height = 640;
                const ctx = canvas.getContext("2d");
                ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
                
                canvas.toBlob(async (blob) => {
                  if (blob) {
                    const { error: thumbError } = await supabase.storage
                      .from("reels")
                      .upload(thumbPath, blob, { contentType: "image/webp" });
                    
                    if (!thumbError) {
                      const { data: { publicUrl: thumbUrl } } = supabase.storage
                        .from("reels")
                        .getPublicUrl(thumbPath);
                      thumbnailUrl = thumbUrl;
                    }
                  }
                  resolve();
                }, "image/webp", 0.6);
              } catch (e) {
                resolve();
              }
            };
          };
          video.onerror = () => resolve();
        });
      } catch (e) {
        console.warn("Thumbnail generation failed, falling back", e);
      }

      setUploadProgress("Saving database entry...");

      // 4. Create Reel DB object
      const reel: Reel = {
        id: uniqueId,
        creator_name: user.name,
        video_url: videoUrl,
        thumbnail_url: thumbnailUrl,
        caption: caption.trim() || null,
        song_name: songName.trim() || null,
        filter_applied: selectedFilter === "none" ? null : REEL_FILTERS.find(f => f.id === selectedFilter)?.css || null,
        template: selectedTemplate === "none" ? null : selectedTemplate,
        likes: [],
        views: 0,
        created_at: Date.now(),
      };

      onUpload(reel);
    } catch (err) {
      console.error("Upload process failed:", err);
      alert("Something went wrong during upload. Please try again.");
      setStep("edit");
    }

    setUploading(false);
  }, [videoFile, videoPreview, caption, songName, selectedFilter, selectedTemplate, user.name, onUpload]);

  return (
    <div className="fixed inset-0 z-[80] bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <button onClick={onClose} disabled={uploading} className="w-10 h-10 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-lg disabled:opacity-40">
          <X className="w-5 h-5" />
        </button>
        <h3 className="font-['Rajdhani'] font-bold text-lg text-foreground">{t.uploadReel}</h3>
        {step === "edit" && (
          <button
            onClick={compressAndUpload}
            disabled={uploading}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-xl font-['Rajdhani'] font-bold text-sm flex items-center gap-1.5 disabled:opacity-40"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Post
          </button>
        )}
        {step !== "edit" && <div className="w-10" />}
      </div>

      {/* Step: Select Video */}
      {step === "select" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6">
          <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center">
            <Upload className="w-10 h-10 text-primary" />
          </div>
          <div className="text-center">
            <h3 className="font-['Rajdhani'] font-bold text-xl text-foreground mb-1">Create a Reel</h3>
            <p className="text-muted-foreground text-sm">Select a video up to 60 seconds</p>
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-8 py-3.5 bg-primary text-primary-foreground rounded-2xl font-['Rajdhani'] font-bold text-lg tracking-wide shadow-lg shadow-primary/25 active:scale-95 transition-transform flex items-center gap-2"
          >
            <Play className="w-5 h-5" /> Select Video
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleFileSelect}
          />
          <p className="text-muted-foreground/50 text-xs text-center">
            Supports MP4, WebM • Max 50MB • Max 60 seconds
          </p>
        </div>
      )}

      {/* Step: Edit */}
      {step === "edit" && videoPreview && (
        <div className="flex-1 overflow-y-auto">
          {/* Video Preview */}
          <div className="relative aspect-[9/16] max-h-[40vh] mx-auto bg-black rounded-xl overflow-hidden m-4">
            <video
              ref={videoRef}
              src={videoPreview}
              className="w-full h-full object-cover"
              loop
              muted
              playsInline
              autoPlay
              style={{
                filter: selectedFilter === "none" ? "none" : REEL_FILTERS.find(f => f.id === selectedFilter)?.css,
              }}
            />

            {/* Template preview overlay */}
            {selectedTemplate === "bold" && caption && (
              <div className="absolute top-1/3 left-3 right-3 pointer-events-none">
                <p className="text-white font-['Rajdhani'] font-bold text-2xl text-center drop-shadow-lg"
                  style={{ textShadow: "0 2px 16px rgba(0,0,0,0.8)" }}>
                  {caption}
                </p>
              </div>
            )}
            {selectedTemplate === "subtitle" && caption && (
              <div className="absolute bottom-16 left-3 right-3 pointer-events-none">
                <div className="bg-black/50 backdrop-blur-sm rounded-lg px-3 py-1.5 mx-auto max-w-[80%]">
                  <p className="text-white text-center text-xs">{caption}</p>
                </div>
              </div>
            )}
            {selectedTemplate === "minimal" && caption && (
              <div className="absolute bottom-4 left-3 pointer-events-none">
                <p className="text-white/80 text-xs">{caption}</p>
              </div>
            )}
          </div>

          {/* Editing controls */}
          <div className="px-4 space-y-5 pb-8">
            {/* Caption */}
            <div>
              <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1.5 flex items-center gap-1.5">
                <Type className="w-3 h-3" /> Caption
              </label>
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={t.addCaption}
                maxLength={150}
                className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
              />
              <p className="text-right text-[10px] text-muted-foreground/40 mt-1">{caption.length}/150</p>
            </div>

            {/* Song Name */}
            <div>
              <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1.5 flex items-center gap-1.5">
                <Music2 className="w-3 h-3" /> Song / Audio
              </label>
              <input
                value={songName}
                onChange={(e) => setSongName(e.target.value)}
                placeholder={t.addSong}
                className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
              />
            </div>

            {/* Filters */}
            <div>
              <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-2">
                🎨 {t.selectFilter}
              </label>
              <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
                {REEL_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFilter(f.id)}
                    className={`flex-shrink-0 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      selectedFilter === f.id
                        ? "bg-primary/15 text-primary border-primary/30"
                        : "bg-secondary text-muted-foreground border-border"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Templates */}
            <div>
              <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-2">
                📋 Text Template
              </label>
              <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
                {REEL_TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.id}
                    onClick={() => setSelectedTemplate(tmpl.id)}
                    className={`flex-shrink-0 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      selectedTemplate === tmpl.id
                        ? "bg-primary/15 text-primary border-primary/30"
                        : "bg-secondary text-muted-foreground border-border"
                    }`}
                  >
                    {tmpl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step: Posting */}
      {step === "posting" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="w-16 h-16 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-foreground font-['Rajdhani'] font-bold text-lg">{t.posting}</p>
          <p className="text-muted-foreground text-sm">{uploadProgress}</p>
        </div>
      )}
    </div>
  );
}
