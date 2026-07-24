import { useState, useEffect } from "react";
import { Search, Loader2, Globe, Sparkles, AlertCircle, Download, Play, Import, ArrowRight } from "lucide-react";
import { useLang } from "../hooks";
import { GENRES } from "../constants";
import type { Quality, Category, Genre } from "../types";

interface MovieRulzGrabberProps {
  onImport: (details: {
    title: string;
    teluguTitle?: string;
    actor?: string;
    genre?: Genre;
    year: string;
    poster: string;
    quality: Quality;
    category: Category;
    videoUrl: string;
    duration?: string;
    rating?: string;
  }) => void;
}

interface GrabbedMovie {
  title: string;
  link: string;
  poster: string;
}

interface LinkDetail {
  label: string;
  url: string;
  type: "magnet" | "host";
}

export default function MovieRulzGrabber({ onImport }: MovieRulzGrabberProps) {
  const { t } = useLang();
  const [urlInput, setUrlInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [moviesList, setMoviesList] = useState<GrabbedMovie[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [scanned, setScanned] = useState(false);

  // Grabbed detail view
  const [grabbedDetails, setGrabbedDetails] = useState<{
    title: string;
    year: string;
    poster: string;
    quality: Quality;
    category: Category;
    videoUrl: string;
    genre: Genre;
    links: LinkDetail[];
  } | null>(null);

  // Scan latest Telugu movies on load
  useEffect(() => {
    handleScanLatest();
  }, []);

  const corsFetch = async (targetUrl: string) => {
    // Using AllOrigins CORS proxy
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
    const res = await fetch(proxyUrl);
    if (!res.ok) throw new Error("CORS Proxy request failed");
    return await res.text();
  };

  const handleScanLatest = async () => {
    setLoading(true);
    setError("");
    setScanned(true);
    try {
      const html = await corsFetch("https://www.5movierulz.vote/category/telugu-featured");
      parseMoviesFromHtml(html);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch latest movies. Check your internet connection.");
    }
    setLoading(false);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setError("");
    setGrabbedDetails(null);
    try {
      const searchUrl = `https://www.5movierulz.vote/search_movies?s=${encodeURIComponent(searchQuery.trim())}`;
      const html = await corsFetch(searchUrl);
      parseMoviesFromHtml(html);
    } catch (err) {
      console.error(err);
      setError("Failed to search movies.");
    }
    setLoading(false);
  };

  const parseMoviesFromHtml = (html: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const films = doc.querySelectorAll("div.film");
    const parsed: GrabbedMovie[] = [];

    films.forEach((film) => {
      const a = film.querySelector("a");
      const img = film.querySelector("img");
      const titleP = film.querySelector("p");

      if (a && img) {
        let link = a.getAttribute("href") || "";
        if (link.startsWith("/")) link = `https://www.5movierulz.vote${link}`;

        let poster = img.getAttribute("src") || "";
        if (poster.startsWith("/")) poster = `https://www.5movierulz.vote${poster}`;

        const title = titleP ? titleP.textContent?.trim() : (a.getAttribute("title") || "");

        parsed.push({
          title: title || "Untitled Movie",
          link,
          poster,
        });
      }
    });

    setMoviesList(parsed);
  };

  const handleGrabDetails = async (movieUrl: string) => {
    setLoading(true);
    setError("");
    setGrabbedDetails(null);
    try {
      const html = await corsFetch(movieUrl);
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");

      // 1. Get raw title
      const entryTitle = doc.querySelector("h2.entry-title a, h2.entry-title");
      const rawTitle = entryTitle ? entryTitle.textContent?.trim() : "";
      if (!rawTitle) throw new Error("Could not find movie title");

      // 2. Extract year (e.g. 2026 or 2025)
      const yearMatch = rawTitle.match(/\b(19|20)\d{2}\b/);
      const year = yearMatch ? yearMatch[0] : new Date().getFullYear().toString();

      // 3. Clean title (removing suffixes like (2026), HDRip, Telugu Dubbed, etc.)
      let cleanTitle = rawTitle
        .replace(/\b(19|20)\d{2}\b/g, "") // Remove year
        .replace(/HDRip|BRRip|DVDScr|DVDRip|WebRip|HDTS|TS/gi, "") // Remove quality tags
        .replace(/\[Telugu\]|\[Telugu Dubbed\]|Telugu Dubbed|Telugu/gi, "") // Remove language tags
        .replace(/[\(\)\[\]\-]/g, "") // Remove brackets/parentheses
        .replace(/\s+/g, " ") // Clean extra spacing
        .trim();

      // capitalize words
      cleanTitle = cleanTitle.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");

      // 4. Poster image
      const contDisplay = doc.querySelector("div.cont_display img");
      let poster = contDisplay ? contDisplay.getAttribute("src") || "" : "";
      if (poster.startsWith("/")) poster = `https://www.5movierulz.vote${poster}`;

      // 5. Detect quality and category
      const isHD = /BRRip|HDRip|1080p|720p/i.test(rawTitle);
      const quality: Quality = isHD ? "HD" : "DVD";

      const isKids = /kids|cartoon|animated|disney/i.test(rawTitle);
      const category: Category = isKids ? "Kids" : "Family";

      // 6. Guess Genre based on common tags or headings
      let selectedGenre: Genre = "Action";
      const tagsc = doc.querySelectorAll("p.tagc a");
      tagsc.forEach(tag => {
        const text = tag.textContent?.trim();
        const matched = GENRES.find(g => text && g.toLowerCase() === text.toLowerCase());
        if (matched) selectedGenre = matched;
      });

      // 7. Extract links
      const links: LinkDetail[] = [];
      const anchors = doc.querySelectorAll("a[href]");

      anchors.forEach(a => {
        const href = a.getAttribute("href") || "";
        const text = a.textContent?.trim() || "";

        if (href.startsWith("magnet:")) {
          // Extract label (e.g. 1080p, 2.9GB, etc.)
          let label = text.replace(/🧲|GET THIS TORRENT/g, "").trim();
          if (!label) {
            const dnMatch = href.match(/&dn=([^&]+)/);
            if (dnMatch) label = decodeURIComponent(dnMatch[1]).substring(0, 30);
          }
          links.push({
            label: label || "Magnet Download",
            url: href,
            type: "magnet"
          });
        } else if (anyHostMatch(href)) {
          links.push({
            label: getHostLabel(href),
            url: href,
            type: "host"
          });
        }
      });

      setGrabbedDetails({
        title: cleanTitle,
        year,
        poster,
        quality,
        category,
        videoUrl: links.length > 0 ? links[0].url : "",
        genre: selectedGenre,
        links,
      });
    } catch (err) {
      console.error(err);
      setError("Failed to fetch movie details. Please enter a valid MovieRulz movie page link.");
    }
    setLoading(false);
  };

  const anyHostMatch = (href: string) => {
    return ["hglink.to", "streamwish", "minochinos.com", "filelions", "vcdnlare.com", "streamlare", "uperbox", "easysyncr"].some(
      h => href.toLowerCase().includes(h)
    );
  };

  const getHostLabel = (href: string) => {
    if (href.includes("hglink.to") || href.includes("streamwish")) return "Streamwish Link (Ad-Free Player)";
    if (href.includes("minochinos.com") || href.includes("filelions")) return "FileLions Stream Link";
    if (href.includes("vcdnlare.com") || href.includes("streamlare")) return "Streamlare Link";
    if (href.includes("uperbox")) return "Uperbox Host Link";
    return "Streaming Server Link";
  };

  const handleImport = (linkUrl: string) => {
    if (!grabbedDetails) return;
    onImport({
      title: grabbedDetails.title,
      year: grabbedDetails.year,
      poster: grabbedDetails.poster,
      quality: grabbedDetails.quality,
      category: grabbedDetails.category,
      genre: grabbedDetails.genre,
      videoUrl: linkUrl,
    });
    setUrlInput("");
    setGrabbedDetails(null);
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-4 space-y-4 mb-4">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-primary" />
        <h3 className="font-['Rajdhani'] font-bold text-lg text-foreground">MovieRulz Auto-Grabber</h3>
        <span className="text-[9px] bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Ad-Free</span>
      </div>

      {/* URL Input */}
      <div className="flex gap-2">
        <input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Paste MovieRulz Link (e.g. https://www.5movierulz.vote/...)"
          className="flex-1 bg-secondary border border-border rounded-xl px-4 py-2.5 text-xs text-foreground focus:outline-none focus:border-primary placeholder:text-muted-foreground/60"
        />
        <button
          onClick={() => handleGrabDetails(urlInput)}
          disabled={loading || !urlInput.trim()}
          className="px-4 py-2 bg-primary text-primary-foreground font-['Rajdhani'] font-bold rounded-xl text-sm flex items-center gap-1.5 disabled:opacity-40"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Import className="w-4 h-4" />}
          Grab
        </button>
      </div>

      {/* Search Input / Quick Scan */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search MovieRulz..."
            className="w-full bg-secondary border border-border rounded-xl pl-9 pr-4 py-2.5 text-xs text-foreground focus:outline-none focus:border-primary placeholder:text-muted-foreground/60"
          />
          <Search className="absolute left-3 top-3.5 w-3.5 h-3.5 text-muted-foreground/60" />
        </div>
        <button
          onClick={handleSearch}
          disabled={loading || !searchQuery.trim()}
          className="px-4 py-2 bg-secondary border border-border hover:border-primary/40 text-foreground font-semibold rounded-xl text-xs disabled:opacity-40"
        >
          Search
        </button>
        <button
          onClick={handleScanLatest}
          disabled={loading}
          className="px-3.5 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-xl text-xs font-semibold flex items-center gap-1"
        >
          <Globe className="w-3.5 h-3.5" /> Latest
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Scanned Results */}
      {moviesList.length > 0 && !grabbedDetails && (
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2 font-semibold">Movies Found ({moviesList.length})</p>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
            {moviesList.map((m) => (
              <div
                key={m.link}
                onClick={() => handleGrabDetails(m.link)}
                className="flex-shrink-0 w-24 bg-secondary/40 border border-border/50 rounded-lg p-1.5 cursor-pointer hover:border-primary/40 hover:scale-[1.02] active:scale-95 transition-all text-center"
              >
                <img src={m.poster} alt={m.title} className="w-full aspect-[2/3] object-cover rounded-md mb-1 bg-muted" />
                <p className="text-[10px] text-foreground font-semibold line-clamp-2 leading-snug">{m.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grabbed details import view */}
      {grabbedDetails && (
        <div className="bg-secondary/40 border border-primary/20 rounded-xl p-3 space-y-3">
          <div className="flex gap-3">
            <img src={grabbedDetails.poster} alt={grabbedDetails.title} className="w-16 h-24 object-cover rounded-lg border border-border shadow-md" />
            <div className="flex-1 min-w-0">
              <h4 className="font-['Rajdhani'] font-bold text-white text-base truncate">{grabbedDetails.title}</h4>
              <p className="text-muted-foreground text-xs">{grabbedDetails.year} · {grabbedDetails.genre}</p>
              <div className="flex gap-1.5 mt-2">
                <span className="text-[9px] bg-primary/10 text-primary border border-primary/25 rounded px-1.5 font-bold uppercase">{grabbedDetails.quality}</span>
                <span className="text-[9px] bg-secondary text-muted-foreground border border-border rounded px-1.5 font-semibold">{grabbedDetails.category}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Select Direct Streaming / Magnet Link:</p>
            {grabbedDetails.links.length === 0 ? (
              <p className="text-xs text-muted-foreground/60 italic">No links extracted. Link must be pasted manually.</p>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {grabbedDetails.links.map((link, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-card border border-border/80 rounded-lg p-2 gap-2 text-xs">
                    <span className="font-medium text-foreground truncate flex-1 flex items-center gap-1.5">
                      {link.type === "magnet" ? <Download className="w-3.5 h-3.5 text-primary flex-shrink-0" /> : <Play className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />}
                      {link.label}
                    </span>
                    <button
                      onClick={() => handleImport(link.url)}
                      className="px-2.5 py-1 bg-primary/15 text-primary border border-primary/25 rounded-md text-[10px] font-bold active:scale-95 transition-transform flex items-center gap-0.5"
                    >
                      Import <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
        </div>
      )}
    </div>
  );
}
