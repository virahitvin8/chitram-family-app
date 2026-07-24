// ─── Types ────────────────────────────────────────────────────────────────────

export type Lang = "en" | "te";
export type Quality = "HD" | "DVD";
export type Category = "Family" | "Kids";
export type Genre = "Drama" | "Comedy" | "Action" | "Thriller" | "Cartoon" | "Animation" | "Learning" | "Romance" | "Other";
export type MainTab = "ALL" | "HD" | "DVD" | "DOWNLOADED" | "FAVORITES" | "LATER";
export type SubTab = "Family" | "Kids";
export type AdminTab = "add" | "movies" | "requests" | "analytics" | "settings";
export type AppScreen = "home" | "reels" | "chat" | "downloads" | "profile";

export interface Movie {
  id: string;
  title: string;
  teluguTitle?: string;
  actor?: string;
  genre?: Genre;
  year: number;
  poster: string;
  quality: Quality;
  category: Category;
  videoUrl: string;
  downloadable?: boolean;
  releaseDate?: string;
  uploadedAt: number;
  rating?: string;
  duration?: string;
}

export interface MovieRequest {
  id: string;
  movieName: string;
  requestedBy: string;
  timestamp: number;
  status: "pending" | "fulfilled";
}

export interface User {
  name: string;
  role: "family" | "admin";
}

export interface ChatMessage {
  id: string;
  sender_name: string;
  message: string | null;
  media_url: string | null;
  media_type: "image" | "video" | "audio" | null;
  timestamp: number;
  reply_to: string | null;
}

export interface PlaybackProgress {
  id: string;
  user_name: string;
  movie_id: string;
  progress_seconds: number;
  duration_seconds: number | null;
  last_watched: number;
}

export interface Reel {
  id: string;
  creator_name: string;
  video_url: string;
  thumbnail_url: string | null;
  caption: string | null;
  song_name: string | null;
  filter_applied: string | null;
  template: string | null;
  likes: string[];
  views: number;
  created_at: number;
}

export interface AppConfig {
  key: string;
  value: string;
  updated_at: number | null;
}

// ─── i18n Strings type ────────────────────────────────────────────────────────

export interface Strings {
  appName: string;
  ngrkOnly: string;
  ngrkSub: string;
  familyLogin: string;
  admin: string;
  ngrkFamilyLogin: string;
  enterFullName: string;
  yourFullName: string;
  namePlaceholder: string;
  nameRequired: string;
  ngrkError: string;
  nameSaved: string;
  enterApp: string;
  adminAccess: string;
  contentMgmt: string;
  password: string;
  enterPassword: string;
  wrongPassword: string;
  adminLogin: string;
  footer: string;
  allMovies: string;
  downloaded: string;
  favorites: string;
  watchLater: string;
  latestFirst: string;
  today: string;
  yesterday: string;
  daysAgo: string;
  noMoviesYet: string;
  noMoviesSection: string;
  noDownloads: string;
  noDownloadsSub: string;
  noFavorites: string;
  noFavoritesSub: string;
  noWatchLater: string;
  noWatchLaterSub: string;
  searchPlaceholder: string;
  resultsFor: string;
  requestMovie: string;
  downloadMovie: string;
  streamOnline: string;
  downloadedAgain: string;
  streamNote: string;
  addedAgo: string;
  noAds: string;
  requestAMovie: string;
  tellUs: string;
  movieNameLabel: string;
  moviePlaceholder: string;
  requestingAs: string;
  submitRequest: string;
  requestSent: string;
  adminWillAdd: string;
  postMovie: string;
  library: string;
  requests: string;
  analytics: string;
  postNewMovie: string;
  moviePosted: string;
  titleLabel: string;
  titlePlaceholder: string;
  teluguTitleLabel: string;
  teluguTitlePlaceholder: string;
  actorLabel: string;
  actorPlaceholder: string;
  genreLabel: string;
  downloadLink: string;
  downloadLinkPlaceholder: string;
  downloadLinkNote: string;
  posterUrl: string;
  posterPlaceholder: string;
  year: string;
  duration: string;
  durationPlaceholder: string;
  quality: string;
  section: string;
  postMovieBtn: string;
  noMoviesAdmin: string;
  noRequests: string;
  pending: string;
  done: string;
  logout: string;
  family: string;
  kids: string;
  ngrkFamilies: string;
  cancel: string;
  addMovie: string;
  movies: string;
  telugu: string;
  english: string;
  rateThis: string;
  yourRating: string;
  totalDownloads: string;
  totalFavorites: string;
  totalRequests: string;
  pendingRequests: string;
  fulfilledRequests: string;
  totalMovies: string;
  hdMovies: string;
  dvdMovies: string;
  kidsMovies: string;
  newThisWeek: string;
  mostFavourited: string;
  noAnalytics: string;
  // New strings for v2 features
  chat: string;
  reels: string;
  profile: string;
  home: string;
  watchNow: string;
  resumeFrom: string;
  startOver: string;
  continueWatching: string;
  sendMessage: string;
  typeMessage: string;
  online: string;
  offline: string;
  uploadReel: string;
  addCaption: string;
  addSong: string;
  selectFilter: string;
  posting: string;
  updateAvailable: string;
  tapToUpdate: string;
  appSettings: string;
  currentVersion: string;
  apkDownloadUrl: string;
  saveSettings: string;
  noReels: string;
  noReelsSub: string;
  share: string;
  copied: string;
}
