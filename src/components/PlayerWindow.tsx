import React, { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Slider } from './ui/slider';
import { 
  Play, 
  Pause, 
  Square, 
  SkipForward, 
  SkipBack,
  Volume2, 
  VolumeX,
  Repeat,
  Shuffle,
  Music,
  Maximize2,
  Minimize2,
  Heart,
  Share,
  Clock,
  Radio
} from 'lucide-react';
import { djamms } from '../utils/djamms-client';
import { usePlayerState } from '../hooks/usePlayerState';
import { formatTime, formatDuration, calculateProgress } from '../utils/player-utils';
import type { HardwareStatus, Track, QueueItem } from '../types/djamms';

interface PlayerWindowProps {
  hardwareStatus: HardwareStatus | null;
  isExpanded?: boolean;
  onToggleExpanded?: () => void;
  className?: string;
}

export function PlayerWindow({ 
  hardwareStatus, 
  isExpanded = false, 
  onToggleExpanded,
  className 
}: PlayerWindowProps) {
  const {
    queue,
    currentTime,
    isLoading,
    handleHardwareCommand
  } = usePlayerState(hardwareStatus);

  const [volume, setVolume] = useState(hardwareStatus?.volume || 0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [previousVolume, setPreviousVolume] = useState(0.7);
  const [isLiked, setIsLiked] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'one' | 'all'>('off');
  const [shuffleMode, setShuffleMode] = useState(false);

  const currentTrack = hardwareStatus?.current_track || queue[0]?.track;
  const progress = currentTrack ? calculateProgress(currentTime, currentTrack.duration) : 0;
  const nextTrack = queue[1]?.track;

  useEffect(() => {
    if (hardwareStatus?.volume !== undefined) {
      setVolume(hardwareStatus.volume);
    }
  }, [hardwareStatus?.volume]);

  const handlePlayPause = () => {
    const command = hardwareStatus?.player_state === 'playing' ? 'pause' : 'play';
    handleHardwareCommand(command);
  };

  const handleVolumeChange = (newVolume: number[]) => {
    const vol = newVolume[0];
    setVolume(vol);
    handleHardwareCommand('volume', { level: vol });
    
    if (vol > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handleMute = () => {
    if (isMuted) {
      setVolume(previousVolume);
      handleHardwareCommand('volume', { level: previousVolume });
      setIsMuted(false);
    } else {
      setPreviousVolume(volume);
      setVolume(0);
      handleHardwareCommand('volume', { level: 0 });
      setIsMuted(true);
    }
  };

  const handleSeek = (newProgress: number[]) => {
    if (!currentTrack) return;
    
    const newTime = (newProgress[0] / 100) * currentTrack.duration;
    // In a real implementation, you'd send a seek command to the player
    handleHardwareCommand('seek', { time: newTime });
  };

  const toggleRepeat = () => {
    const modes: Array<'off' | 'one' | 'all'> = ['off', 'one', 'all'];
    const currentIndex = modes.indexOf(repeatMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    setRepeatMode(nextMode);
    handleHardwareCommand('repeat', { mode: nextMode });
  };

  const toggleShuffle = () => {
    setShuffleMode(!shuffleMode);
    handleHardwareCommand('shuffle', { enabled: !shuffleMode });
  };

  const toggleLike = () => {
    setIsLiked(!isLiked);
    // In a real implementation, you'd save this to the user's favorites
  };

  const shareTrack = () => {
    if (!currentTrack) return;
    
    const shareText = `Now playing: ${currentTrack.title} by ${currentTrack.artist}`;
    if (navigator.share) {
      navigator.share({
        title: 'DJAMMS - Now Playing',
        text: shareText,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(shareText);
    }
  };

  if (isExpanded) {
    return (
      <div className={`h-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white ${className}`}>
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="p-6 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="bg-white/10 text-white border-white/20">
                <Radio className="h-3 w-3 mr-1" />
                Live
              </Badge>
              <span className="text-sm text-white/70">DJAMMS Player</span>
            </div>
            
            {onToggleExpanded && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleExpanded}
                className="text-white hover:bg-white/10"
              >
                <Minimize2 className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Main Content */}
          <div className="flex-1 flex">
            {/* Left Side - Album Art & Controls */}
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              {currentTrack ? (
                <div className="text-center max-w-lg">
                  {/* Album Art */}
                  <div className="mb-8">
                    {currentTrack.thumbnail ? (
                      <img 
                        src={currentTrack.thumbnail}
                        alt={currentTrack.title}
                        className="w-80 h-80 mx-auto rounded-3xl shadow-2xl object-cover"
                      />
                    ) : (
                      <div className="w-80 h-80 mx-auto rounded-3xl bg-white/10 flex items-center justify-center shadow-2xl">
                        <Music className="h-40 w-40 text-white/30" />
                      </div>
                    )}
                  </div>

                  {/* Track Info */}
                  <div className="space-y-4 mb-8">
                    <h1 className="text-4xl font-bold">{currentTrack.title}</h1>
                    <p className="text-2xl text-white/70">{currentTrack.artist}</p>
                    
                    <div className="flex items-center justify-center gap-4">
                      <Badge variant="outline" className="bg-white/10 text-white border-white/20">
                        {hardwareStatus?.player_state?.toUpperCase() || 'READY'}
                      </Badge>
                      
                      {nextTrack && (
                        <div className="text-sm text-white/50">
                          Up next: {nextTrack.title}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-3 mb-8">
                    <Slider
                      value={[progress]}
                      onValueChange={handleSeek}
                      max={100}
                      step={0.1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-white/70">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatDuration(currentTrack.duration)}</span>
                    </div>
                  </div>

                  {/* Main Controls */}
                  <div className="flex items-center justify-center gap-6 mb-8">
                    <Button
                      variant="ghost"
                      size="lg"
                      onClick={toggleShuffle}
                      className={`text-white hover:bg-white/10 ${shuffleMode ? 'text-primary' : ''}`}
                    >
                      <Shuffle className="h-6 w-6" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="lg"
                      onClick={() => handleHardwareCommand('previous')}
                      className="text-white hover:bg-white/10"
                      disabled={isLoading}
                    >
                      <SkipBack className="h-6 w-6" />
                    </Button>

                    <Button
                      size="lg"
                      onClick={handlePlayPause}
                      disabled={isLoading}
                      className="w-16 h-16 rounded-full bg-white text-black hover:bg-white/90"
                    >
                      {hardwareStatus?.player_state === 'playing' ? (
                        <Pause className="h-8 w-8" />
                      ) : (
                        <Play className="h-8 w-8 ml-1" />
                      )}
                    </Button>

                    <Button
                      variant="ghost"
                      size="lg"
                      onClick={() => handleHardwareCommand('skip')}
                      className="text-white hover:bg-white/10"
                      disabled={isLoading}
                    >
                      <SkipForward className="h-6 w-6" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="lg"
                      onClick={toggleRepeat}
                      className={`text-white hover:bg-white/10 ${repeatMode !== 'off' ? 'text-primary' : ''}`}
                    >
                      <Repeat className="h-6 w-6" />
                      {repeatMode === 'one' && (
                        <span className="absolute -top-1 -right-1 text-xs">1</span>
                      )}
                    </Button>
                  </div>

                  {/* Secondary Controls */}
                  <div className="flex items-center justify-center gap-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={toggleLike}
                      className={`text-white hover:bg-white/10 ${isLiked ? 'text-red-400' : ''}`}
                    >
                      <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={shareTrack}
                      className="text-white hover:bg-white/10"
                    >
                      <Share className="h-5 w-5" />
                    </Button>

                    {/* Volume Control */}
                    <div className="flex items-center gap-3 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleMute}
                        className="text-white hover:bg-white/10"
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="h-5 w-5" />
                        ) : (
                          <Volume2 className="h-5 w-5" />
                        )}
                      </Button>
                      
                      <Slider
                        value={[volume]}
                        onValueChange={handleVolumeChange}
                        max={1}
                        step={0.05}
                        className="w-24"
                      />
                      
                      <span className="text-sm text-white/70 min-w-8">
                        {Math.round(volume * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-80 h-80 mx-auto rounded-3xl bg-white/5 flex items-center justify-center shadow-2xl mb-8">
                    <Music className="h-40 w-40 text-white/20" />
                  </div>
                  <h1 className="text-4xl font-bold mb-4">No Track Playing</h1>
                  <p className="text-xl text-white/70">Queue is empty or player is stopped</p>
                </div>
              )}
            </div>

            {/* Right Side - Queue Preview */}
            <div className="w-96 border-l border-white/10 bg-black/20 p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Up Next
              </h2>
              
              <div className="space-y-3 max-h-96 overflow-auto">
                {queue.slice(1, 11).map((item, index) => (
                  <div key={item.id} className="flex items-center gap-3 p-2 rounded bg-white/5">
                    <span className="text-sm text-white/50 min-w-6">
                      {index + 2}
                    </span>
                    
                    {item.track.thumbnail ? (
                      <img 
                        src={item.track.thumbnail}
                        alt={item.track.title}
                        className="w-8 h-8 rounded object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center">
                        <Music className="h-4 w-4 text-white/30" />
                      </div>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-white truncate">{item.track.title}</div>
                      <div className="text-xs text-white/50 truncate">{item.track.artist}</div>
                    </div>
                    
                    <Badge variant="outline" className="text-xs bg-white/10 text-white border-white/20">
                      {item.priority}
                    </Badge>
                  </div>
                ))}
                
                {queue.length > 11 && (
                  <div className="text-center text-white/50 text-sm py-2">
                    +{queue.length - 11} more tracks
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Compact mode
  return (
    <Card className={`bg-background/95 backdrop-blur ${className}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {/* Track Info */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {currentTrack?.thumbnail ? (
              <img 
                src={currentTrack.thumbnail}
                alt={currentTrack.title}
                className="w-12 h-12 rounded object-cover"
              />
            ) : (
              <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
                <Music className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
            
            <div className="flex-1 min-w-0">
              {currentTrack ? (
                <>
                  <h4 className="font-medium truncate">{currentTrack.title}</h4>
                  <p className="text-sm text-muted-foreground truncate">{currentTrack.artist}</p>
                </>
              ) : (
                <>
                  <h4 className="font-medium">No track playing</h4>
                  <p className="text-sm text-muted-foreground">Queue is empty</p>
                </>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleHardwareCommand('previous')}
              disabled={isLoading}
            >
              <SkipBack className="h-4 w-4" />
            </Button>

            <Button
              size="sm"
              onClick={handlePlayPause}
              disabled={isLoading}
            >
              {hardwareStatus?.player_state === 'playing' ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleHardwareCommand('skip')}
              disabled={isLoading}
            >
              <SkipForward className="h-4 w-4" />
            </Button>

            {onToggleExpanded && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleExpanded}
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Progress */}
          {currentTrack && (
            <div className="w-32">
              <Progress value={progress} className="h-1" />
            </div>
          )}

          {/* Volume */}
          <div className="flex items-center gap-2 min-w-24">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMute}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </Button>
            
            <Slider
              value={[volume]}
              onValueChange={handleVolumeChange}
              max={1}
              step={0.05}
              className="w-16"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}