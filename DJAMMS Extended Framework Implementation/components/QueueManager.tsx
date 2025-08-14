import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Alert, AlertDescription } from './ui/alert';
import { 
  Music, 
  Clock, 
  Star, 
  Crown, 
  Trash2, 
  ArrowUp, 
  ArrowDown,
  Play,
  Pause,
  SkipForward,
  MoreVertical,
  Users,
  AlertTriangle
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { djamms } from '../utils/djamms-client';
import type { QueueItem, Track, User } from '../types/djamms';

interface QueueManagerProps {
  user: User | null;
  isAdmin?: boolean;
  className?: string;
}

interface QueueStats {
  totalTracks: number;
  estimatedWaitTime: number;
  averageTrackLength: number;
  priorityDistribution: { [key: string]: number };
}

export function QueueManager({ user, isAdmin = false, className }: QueueManagerProps) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<QueueItem | null>(null);

  // Load queue data
  useEffect(() => {
    loadQueue();
    
    // Set up real-time polling
    const interval = setInterval(loadQueue, 2000);
    return () => clearInterval(interval);
  }, []);

  // Listen for real-time queue updates
  useEffect(() => {
    const handleQueueUpdate = (updatedQueue: QueueItem[]) => {
      setQueue(updatedQueue);
      calculateStats(updatedQueue);
    };

    djamms.on('queue:updated', handleQueueUpdate);
    return () => djamms.off('queue:updated', handleQueueUpdate);
  }, []);

  const loadQueue = async () => {
    try {
      const queueData = await djamms.getQueue();
      setQueue(queueData);
      calculateStats(queueData);
      
      // Set currently playing track
      if (queueData.length > 0) {
        setCurrentlyPlaying(queueData[0]);
      }
    } catch (err) {
      console.error('Failed to load queue:', err);
      setError('Failed to load queue data');
    }
  };

  const calculateStats = useCallback((queueData: QueueItem[]) => {
    if (queueData.length === 0) {
      setStats(null);
      return;
    }

    const totalTracks = queueData.length;
    const averageTrackLength = queueData.reduce((sum, item) => sum + (item.track.duration || 180), 0) / totalTracks;
    const estimatedWaitTime = queueData.slice(1).reduce((sum, item) => sum + (item.track.duration || 180), 0);
    
    const priorityDistribution = queueData.reduce((acc, item) => {
      acc[item.priority] = (acc[item.priority] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    setStats({
      totalTracks,
      estimatedWaitTime,
      averageTrackLength,
      priorityDistribution
    });
  }, []);

  const removeFromQueue = async (itemId: string) => {
    if (!isAdmin && !user) return;
    
    setIsLoading(true);
    try {
      const result = await djamms.removeFromQueue(itemId);
      if (!result.success) {
        setError(result.error || 'Failed to remove track');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove track');
    } finally {
      setIsLoading(false);
    }
  };

  const moveTrack = async (itemId: string, direction: 'up' | 'down') => {
    if (!isAdmin) return;
    
    const currentIndex = queue.findIndex(item => item.id === itemId);
    if (currentIndex === -1) return;
    
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= queue.length) return;

    // Create new queue with moved item
    const newQueue = [...queue];
    const [movedItem] = newQueue.splice(currentIndex, 1);
    newQueue.splice(newIndex, 0, movedItem);
    
    // Update positions
    newQueue.forEach((item, index) => {
      item.position = index;
    });

    try {
      // This would typically be a reorder endpoint
      setQueue(newQueue);
    } catch (err) {
      setError('Failed to reorder queue');
      loadQueue(); // Reload on failure
    }
  };

  const clearQueue = async () => {
    if (!isAdmin) return;
    
    setIsLoading(true);
    try {
      const result = await djamms.clearQueue();
      if (!result.success) {
        setError(result.error || 'Failed to clear queue');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear queue');
    } finally {
      setIsLoading(false);
    }
  };

  const skipCurrentTrack = async () => {
    if (!isAdmin) return;
    
    try {
      await djamms.sendHardwareCommand('skip');
    } catch (err) {
      setError('Failed to skip track');
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent':
      case 'vip':
        return <Crown className="h-3 w-3" />;
      case 'high':
      case 'paid':
        return <Star className="h-3 w-3" />;
      default:
        return <Music className="h-3 w-3" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
      case 'vip':
        return 'destructive';
      case 'high':
      case 'paid':
        return 'default';
      default:
        return 'secondary';
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatWaitTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <div className={className}>
      {/* Queue Statistics */}
      {stats && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Queue Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <div className="text-2xl font-bold">{stats.totalTracks}</div>
                <div className="text-muted-foreground">Total Tracks</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{formatWaitTime(stats.estimatedWaitTime)}</div>
                <div className="text-muted-foreground">Est. Wait Time</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{formatTime(Math.round(stats.averageTrackLength))}</div>
                <div className="text-muted-foreground">Avg. Length</div>
              </div>
              <div className="text-center">
                <div className="flex justify-center gap-1">
                  {Object.entries(stats.priorityDistribution).map(([priority, count]) => (
                    <Badge key={priority} variant={getPriorityColor(priority)} className="text-xs">
                      {count}
                    </Badge>
                  ))}
                </div>
                <div className="text-muted-foreground">Priority Mix</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Queue Display */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Playback Queue
            </CardTitle>
            <CardDescription>
              {queue.length} tracks • {currentlyPlaying ? 'Now Playing' : 'Ready to play'}
            </CardDescription>
          </div>
          
          {isAdmin && (
            <div className="flex gap-2">
              <Button 
                onClick={skipCurrentTrack}
                size="sm" 
                variant="outline"
                disabled={isLoading || !currentlyPlaying}
              >
                <SkipForward className="h-4 w-4" />
              </Button>
              <Button 
                onClick={clearQueue}
                size="sm" 
                variant="destructive"
                disabled={isLoading || queue.length === 0}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {error && (
            <div className="p-4">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            </div>
          )}

          <ScrollArea className="h-96">
            {queue.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <Music className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Queue is Empty</h3>
                <p className="text-muted-foreground">
                  No tracks are currently queued for playback
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {queue.map((item, index) => (
                  <div
                    key={item.id}
                    className={`p-4 hover:bg-accent/50 transition-colors ${
                      index === 0 ? 'bg-primary/5 border-l-4 border-l-primary' : ''
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Position & Status */}
                      <div className="flex flex-col items-center gap-1 min-w-12">
                        <Badge 
                          variant={index === 0 ? 'default' : 'outline'}
                          className="text-xs min-w-8 text-center"
                        >
                          {index === 0 ? (
                            <div className="flex items-center gap-1">
                              <Play className="h-3 w-3" />
                              NOW
                            </div>
                          ) : (
                            index + 1
                          )}
                        </Badge>
                        {index > 0 && (
                          <div className="text-xs text-muted-foreground">
                            ~{formatWaitTime(
                              queue.slice(0, index).reduce((sum, q) => sum + (q.track.duration || 180), 0)
                            )}
                          </div>
                        )}
                      </div>

                      {/* Track Info */}
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {item.track.thumbnail ? (
                          <img 
                            src={item.track.thumbnail}
                            alt={item.track.title}
                            className="w-12 h-12 rounded object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
                            <Music className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                        
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium truncate">{item.track.title}</h4>
                          <p className="text-sm text-muted-foreground truncate">{item.track.artist}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground">
                              {formatTime(item.track.duration || 180)}
                            </span>
                            <span className="text-xs text-muted-foreground">•</span>
                            <span className="text-xs text-muted-foreground">
                              Added {new Date(item.added_at).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Priority Badge */}
                      <Badge 
                        variant={getPriorityColor(item.priority)}
                        className="flex items-center gap-1"
                      >
                        {getPriorityIcon(item.priority)}
                        {item.priority.toUpperCase()}
                      </Badge>

                      {/* Actions */}
                      {(isAdmin || (user && item.user_id === user.id)) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {isAdmin && index > 0 && (
                              <>
                                <DropdownMenuItem 
                                  onClick={() => moveTrack(item.id, 'up')}
                                  disabled={isLoading}
                                >
                                  <ArrowUp className="h-4 w-4 mr-2" />
                                  Move Up
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => moveTrack(item.id, 'down')}
                                  disabled={isLoading || index === queue.length - 1}
                                >
                                  <ArrowDown className="h-4 w-4 mr-2" />
                                  Move Down
                                </DropdownMenuItem>
                                <Separator />
                              </>
                            )}
                            <DropdownMenuItem 
                              onClick={() => removeFromQueue(item.id)}
                              disabled={isLoading}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}