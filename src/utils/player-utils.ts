// Player utility functions
export const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export const formatDuration = (duration: number): string => {
  return duration > 0 ? formatTime(duration) : '0:00';
};

export const calculateProgress = (currentTime: number, duration: number): number => {
  return duration > 0 ? (currentTime / duration) * 100 : 0;
};

export const getPlayerStateIcon = (state: string) => {
  switch (state) {
    case 'playing':
      return 'pause';
    case 'paused':
    case 'stopped':
    default:
      return 'play';
  }
};

export const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'urgent':
      return 'border-red-400 text-red-300';
    case 'high':
      return 'border-yellow-400 text-yellow-300';
    default:
      return 'border-white/20 text-white/70';
  }
};