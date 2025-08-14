import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { ScrollArea } from './ui/scroll-area';
import { 
  Search, 
  Music, 
  Plus, 
  Clock,
  Loader2,
  Youtube,
  Monitor,
  Hand
} from 'lucide-react';
import { djamms } from '../utils/djamms-client';
import type { SystemConfig, Track, QueueItem, HardwareStatus } from '../types/djamms';

interface KioskProps {
  systemConfig: SystemConfig | null;
  hardwareStatus: HardwareStatus | null;
}

export function Kiosk({ systemConfig, hardwareStatus }: KioskProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);

  // Load initial queue data
  useEffect(() => {
    loadQueue();
    
    // Set up polling for queue updates
    const interval = setInterval(loadQueue, 2000);
    return () => clearInterval(interval);
  }, []);

  // Listen for queue updates
  useEffect(() => {
    const handleQueueUpdate = (updatedQueue: QueueItem[]) => {
      setQueue(updatedQueue);
    };

    djamms.on('queue:updated', handleQueueUpdate);
    return () => djamms.off('queue:updated', handleQueueUpdate);
  }, []);

  const loadQueue = async () => {
    try {
      const queueData = await djamms.getQueue();
      setQueue(queueData);
    } catch (err) {
      console.error('Failed to load queue:', err);
    }
  };

  const handleSearch = async (query?: string) => {
    const searchTerm = query || searchQuery;
    
    if (!searchTerm.trim()) return;
    
    setIsSearching(true);
    setError(null);
    
    try {
      const results = await djamms.searchYouTube(searchTerm, 12);
      setSearchResults(results);
      
      if (results.length === 0) {
        setError('No tracks found for your search');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setIsSearching(false);
    }
  };

  const addToQueue = async (track: Track) => {
    setIsLoading(true);
    
    try {
      const result = await djamms.addToQueue(track, 'normal');
      
      if (result.success) {
        setError(null);
        setSelectedTrack(track);
        
        // Clear selection after 3 seconds
        setTimeout(() => {
          setSelectedTrack(null);
        }, 3000);
      } else {
        setError(result.error || 'Failed to add track to queue');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add track to queue');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick search suggestions
  const quickSearches = [
    'Top Hits', 'Classic Rock', 'Pop Music', 'Hip Hop', 
    'Electronic', 'Country', 'Jazz', 'Reggae'
  ];

  const TrackCard = ({ track, isLarge = false }: { track: Track; isLarge?: boolean }) => (
    <Card 
      className={`cursor-pointer hover:bg-accent hover:border-primary transition-all duration-200 ${
        selectedTrack?.id === track.id ? 'border-primary bg-primary/10' : ''
      } ${isLarge ? 'p-2' : ''}`}
      onClick={() => addToQueue(track)}
    >
      <CardContent className={`${isLarge ? 'p-6' : 'p-4'}`}>
        <div className="flex items-center gap-4">
          {track.thumbnail ? (
            <img 
              src={track.thumbnail} 
              alt={track.title}
              className={`${isLarge ? 'w-16 h-16' : 'w-12 h-12'} rounded object-cover`}
            />
          ) : (
            <div className={`${isLarge ? 'w-16 h-16' : 'w-12 h-12'} rounded bg-muted flex items-center justify-center`}>
              <Music className={`${isLarge ? 'h-8 w-8' : 'h-6 w-6'} text-muted-foreground`} />
            </div>
          )}
          
          <div className="flex-1 min-w-0">
            <h4 className={`${isLarge ? 'text-base' : 'text-sm'} font-medium truncate`}>
              {track.title}
            </h4>
            <p className={`${isLarge ? 'text-sm' : 'text-xs'} text-muted-foreground truncate`}>
              {track.artist}
            </p>
            {track.youtube_id && (
              <Badge variant="outline" className="mt-1">
                <Youtube className="h-3 w-3 mr-1" />
                YouTube
              </Badge>
            )}
          </div>
          
          <div className="flex items-center">
            <Button
              size={isLarge ? 'default' : 'sm'}
              disabled={isLoading}
              className="touch-manipulation"
            >
              {selectedTrack?.id === track.id ? (
                'Added!'
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Kiosk Header */}
      <div className="p-8 bg-gradient-to-r from-primary/10 to-accent">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-4 mb-4">
            <Monitor className="h-12 w-12" />
            <div>
              <h1 className="text-3xl font-bold">DJAMMS Kiosk</h1>
              <p className="text-lg text-muted-foreground">Touch to select your music</p>
            </div>
          </div>
          
          <div className="flex items-center justify-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <Badge variant={hardwareStatus?.hardware_connected ? 'default' : 'secondary'}>
                <Music className="h-3 w-3 mr-1" />
                {hardwareStatus?.player_state || 'Ready'}
              </Badge>
            </div>
            
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>{queue.length} tracks in queue</span>
            </div>
          </div>
        </div>

        {error && (
          <Alert className="max-w-md mx-auto">
            <AlertDescription className="text-center">{error}</AlertDescription>
          </Alert>
        )}
      </div>

      {/* Search Section */}
      <div className="p-8">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl flex items-center justify-center gap-3">
              <Search className="h-6 w-6" />
              Search for Music
            </CardTitle>
            <CardDescription className="text-lg">
              {systemConfig?.youtube_api_key ? 
                'Enter a song, artist, or album name' :
                'Music search is currently unavailable'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Search Input */}
            <div className="flex gap-3">
              <Input
                placeholder="Search for your favorite music..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="text-lg p-6 touch-manipulation"
                disabled={!systemConfig?.youtube_api_key}
              />
              <Button 
                onClick={() => handleSearch()}
                disabled={isSearching || !searchQuery.trim() || !systemConfig?.youtube_api_key}
                size="lg"
                className="px-8 touch-manipulation"
              >
                {isSearching ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Search className="h-5 w-5" />
                )}
              </Button>
            </div>

            {/* Quick Search Buttons */}
            {systemConfig?.youtube_api_key && (
              <div>
                <p className="text-sm text-muted-foreground mb-3 text-center">Or try these popular searches:</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {quickSearches.map((term) => (
                    <Button
                      key={term}
                      variant="outline"
                      onClick={() => handleSearch(term)}
                      disabled={isSearching}
                      className="touch-manipulation"
                    >
                      {term}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Results and Queue Section */}
      <div className="flex-1 p-8 pt-0">
        <div className="grid gap-8 lg:grid-cols-2 max-w-7xl mx-auto">
          {/* Search Results */}
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Music className="h-5 w-5" />
                Search Results
              </CardTitle>
              {searchResults.length > 0 && (
                <CardDescription>
                  Found {searchResults.length} tracks
                </CardDescription>
              )}
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                {searchResults.length > 0 ? (
                  <div className="space-y-3">
                    {searchResults.map((track) => (
                      <TrackCard key={track.id} track={track} isLarge />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <Hand className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-medium mb-2">Ready to Search</h3>
                    <p className="text-muted-foreground max-w-sm">
                      {systemConfig?.youtube_api_key ? 
                        'Use the search above to find music and add it to the queue' :
                        'Music search is currently unavailable. Please contact staff.'
                      }
                    </p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Current Queue */}
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Up Next
              </CardTitle>
              <CardDescription>
                Current playback queue ({queue.length} tracks)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                {queue.length > 0 ? (
                  <div className="space-y-3">
                    {queue.slice(0, 15).map((item, index) => (
                      <Card key={item.id} className={index === 0 ? 'border-primary bg-primary/5' : ''}>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <Badge variant={index === 0 ? 'default' : 'outline'} className="min-w-16">
                              {index === 0 ? 'Playing' : `#${item.position + 1}`}
                            </Badge>
                            
                            {item.track.thumbnail ? (
                              <img 
                                src={item.track.thumbnail} 
                                alt={item.track.title}
                                className="w-10 h-10 rounded object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                                <Music className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                            
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium truncate">{item.track.title}</h4>
                              <p className="text-sm text-muted-foreground truncate">{item.track.artist}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    
                    {queue.length > 15 && (
                      <Card className="border-dashed">
                        <CardContent className="p-4 text-center">
                          <p className="text-muted-foreground">
                            ... and {queue.length - 15} more tracks
                          </p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <Clock className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-medium mb-2">Queue is Empty</h3>
                    <p className="text-muted-foreground max-w-sm">
                      No music is currently queued. Search and add tracks to get the party started!
                    </p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}