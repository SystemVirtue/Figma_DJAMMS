import React from 'react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Play, Pause, Square, SkipForward, Volume2, Music } from 'lucide-react';
import { formatTime, formatDuration, calculateProgress, getPlayerStateIcon } from '../../utils/player-utils';
import type { Track, HardwareStatus } from '../../types/djamms';

interface CurrentTrackDisplayProps {
  currentTrack: Track | null;
  hardwareStatus: HardwareStatus | null;
  currentTime: number;
  isLoading: boolean;
  onHardwareCommand: (command: string, data?: any) => void;
}

export function CurrentTrackDisplay({
  currentTrack,
  hardwareStatus,
  currentTime,
  isLoading,
  onHardwareCommand
}: CurrentTrackDisplayProps) {
  const progress = currentTrack ? calculateProgress(currentTime, currentTrack.duration) : 0;
  const playIcon = getPlayerStateIcon(hardwareStatus?.player_state || '');

  if (!currentTrack) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-64 h-64 mx-auto rounded-2xl bg-white/10 flex items-center justify-center shadow-2xl mb-8">
            <Music className="h-32 w-32 text-white/30" />
          </div>
          <h2 className="text-4xl font-bold mb-4">No Track Playing</h2>
          <p className="text-xl text-white/70">Ready to play</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center max-w-2xl">
        {/* Album Art */}
        <div className="mb-8">
          {currentTrack.thumbnail ? (
            <img 
              src={currentTrack.thumbnail}
              alt={currentTrack.title}
              className="w-64 h-64 mx-auto rounded-2xl shadow-2xl object-cover"
            />
          ) : (
            <div className="w-64 h-64 mx-auto rounded-2xl bg-white/10 flex items-center justify-center shadow-2xl">
              <Music className="h-32 w-32 text-white/50" />
            </div>
          )}
        </div>

        {/* Track Info */}
        <div className="space-y-3 mb-8">
          <h2 className="text-4xl font-bold truncate">{currentTrack.title}</h2>
          <p className="text-2xl text-white/70 truncate">{currentTrack.artist}</p>
          
          {hardwareStatus?.player_state && (
            <Badge 
              variant="outline"
              className="text-lg px-4 py-2 bg-white/10 text-white border-white/20"
            >
              {hardwareStatus.player_state.toUpperCase()}
            </Badge>
          )}
        </div>

        {/* Progress Bar */}
        <div className="space-y-2 mb-8">
          <Progress value={progress} className="h-2 bg-white/20" />
          <div className="flex justify-between text-sm text-white/70">
            <span>{formatTime(currentTime)}</span>
            <span>{formatDuration(currentTrack.duration)}</span>
          </div>
        </div>

        {/* Player Controls */}
        <div className="flex items-center justify-center gap-6 mb-8">
          <Button
            size="lg"
            variant="outline"
            onClick={() => onHardwareCommand('stop')}
            disabled={isLoading}
            className="w-14 h-14 rounded-full bg-white/10 border-white/20 hover:bg-white/20 text-white"
          >
            <Square className="h-6 w-6" />
          </Button>

          <Button
            size="lg"
            onClick={() => onHardwareCommand(playIcon === 'play' ? 'play' : 'pause')}
            disabled={isLoading}
            className="w-20 h-20 rounded-full bg-primary hover:bg-primary/90"
          >
            {playIcon === 'play' ? (
              <Play className="h-8 w-8 ml-1" />
            ) : (
              <Pause className="h-8 w-8" />
            )}
          </Button>

          <Button
            size="lg"
            variant="outline"
            onClick={() => onHardwareCommand('skip')}
            disabled={isLoading}
            className="w-14 h-14 rounded-full bg-white/10 border-white/20 hover:bg-white/20 text-white"
          >
            <SkipForward className="h-6 w-6" />
          </Button>
        </div>

        {/* Volume Control */}
        <div className="max-w-xs mx-auto">
          <div className="flex items-center gap-4">
            <Volume2 className="h-5 w-5 text-white/70" />
            <div className="flex-1">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={hardwareStatus?.volume || 0.7}
                onChange={(e) => {
                  const volume = parseFloat(e.target.value);
                  onHardwareCommand('volume', { level: volume });
                }}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer range-slider"
              />
            </div>
            <span className="text-sm text-white/70 min-w-8">
              {Math.round((hardwareStatus?.volume || 0.7) * 100)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}