// Player UI constants
export const POLL_INTERVAL = 2000; // 2 seconds
export const PROGRESS_UPDATE_INTERVAL = 1000; // 1 second
export const DEFAULT_TRACK_DURATION = 180; // 3 minutes in seconds

export const PLAYER_STYLES = {
  container: "h-full flex flex-col bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white",
  header: "p-6 border-b border-white/10",
  albumArt: "w-64 h-64 mx-auto rounded-2xl shadow-2xl object-cover",
  albumArtPlaceholder: "w-64 h-64 mx-auto rounded-2xl bg-white/10 flex items-center justify-center shadow-2xl",
  trackTitle: "text-4xl font-bold truncate",
  trackArtist: "text-2xl text-white/70 truncate",
  controlButton: "w-14 h-14 rounded-full bg-white/10 border-white/20 hover:bg-white/20 text-white",
  playButton: "w-20 h-20 rounded-full bg-primary hover:bg-primary/90",
  queueSidebar: "w-96 border-l border-white/10 bg-black/20",
  progressBar: "h-2 bg-white/20",
  volumeSlider: "w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer range-slider"
};