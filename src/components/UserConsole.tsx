import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { ScrollArea } from './ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import {
  Search,
  Music,
  Plus,
  Play,
  Heart,
  Clock,
  Loader2,
  Youtube,
  Share,
  Star,
  User as UserIcon
} from 'lucide-react';
import { djamms } from '../utils/djamms-client';
import type { User, SystemConfig, Track, Playlist, QueueItem } from '../types/djamms';

interface UserConsoleProps {
  user: User | null;
  systemConfig: SystemConfig | null;
}

export function UserConsole({ user, systemConfig }: UserConsoleProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  // Load initial data
  useEffect(() => {
    loadData();
    
    // Set up polling for queue updates
    const interval = setInterval(loadQueue, 3000);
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

  const loadData = async () => {
    try {
      const [playlistsData, queueData] = await Promise.all([
        djamms.getPlaylists(),
        djamms.getQueue()
      ]);
      
      setPlaylists(playlistsData);
      setQueue(queueData);
    } catch (err) {
      console.error('Failed to load user console data:', err);
    }
  };

  const loadQueue = async () => {
    try {
      const queueData = await djamms.getQueue();
      setQueue(queueData);
    } catch (err) {
      console.error('Failed to load queue:', err);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    setError(null);
    
    try {
      const results = await djamms.searchYouTube(searchQuery, 20);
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

  const addToQueue = async (track: Track, priority: 'normal' | 'high' = 'normal') => {
    setIsLoading(true);
    
    try {
      const result = await djamms.addToQueue(track, priority);
      
      if (result.success) {
        setError(null);
      } else {
        setError(result.error || 'Failed to add track to queue');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add track to queue');
    } finally {
      setIsLoading(false);
    }
  };

  const createPlaylist = async () => {
    if (!newPlaylistName.trim()) return;
    
    setIsLoading(true);
    
    try {
      const result = await djamms.createPlaylist(newPlaylistName);
      
      if (result.success) {
        setPlaylists(prev => [...prev, result.playlist]);
        setNewPlaylistName('');
        setIsCreateDialogOpen(false);
        setError(null);
      } else {
        setError(result.error || 'Failed to create playlist');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create playlist');
    } finally {
      setIsLoading(false);
    }
  };

  const TrackCard = ({ track, showAddToQueue = true }: { track: Track; showAddToQueue?: boolean }) => (
    <Card className="hover:bg-accent transition-colors">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {track.thumbnail ? (
            <img 
              src={track.thumbnail} 
              alt={track.title}
              className="w-12 h-12 rounded object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
              <Music className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium truncate">{track.title}</h4>
            <p className="text-xs text-muted-foreground truncate">{track.artist}</p>
            {track.youtube_id && (
              <Badge variant="outline" className="mt-1">
                <Youtube className="h-3 w-3 mr-1" />
                YouTube
              </Badge>
            )}
          </div>
          
          {showAddToQueue && user && (
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => addToQueue(track, 'normal')}
                disabled={isLoading}
              >
                <Plus className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => addToQueue(track, 'high')}
                disabled={isLoading}
                title="Add with high priority"
              >
                <Star className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="h-full flex flex-col">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl">Music Console</h2>
            <p className="text-muted-foreground">
              Search, discover, and queue your favorite tracks
            </p>
          </div>
          
          {user && (
            <div className="flex items-center gap-2">
              <UserIcon className="h-4 w-4" />
              <span className="text-sm">{user.name}</span>
            </div>
          )}
        </div>

        {error && (
          <Alert className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>

      <div className="flex-1 px-6 pb-6">
        <Tabs defaultValue="search" className="h-full">
          <TabsList className="mb-6">
            <TabsTrigger value="search">Search Music</TabsTrigger>
            <TabsTrigger value="queue">Current Queue</TabsTrigger>
            <TabsTrigger value="playlists">My Playlists</TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="h-full space-y-6">
            {/* Search Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="h-5 w-5" />
                  Music Search
                </CardTitle>
                <CardDescription>
                  Search for music from YouTube and other sources
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSearch} className="flex gap-2">
                  <Input
                    placeholder="Search for songs, artists, or albums..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1"
                  />
                  <Button type="submit" disabled={isSearching || !searchQuery.trim()}>
                    {isSearching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Search Results</CardTitle>
                  <CardDescription>
                    Found {searchResults.length} tracks matching "{searchQuery}"
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-96">
                    <div className="space-y-3">
                      {searchResults.map((track) => (
                        <TrackCard key={track.id} track={track} />
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}

            {/* Search prompt */}
            {searchResults.length === 0 && !isSearching && (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Search className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Start Searching</h3>
                  <p className="text-muted-foreground text-center max-w-sm">
                    {systemConfig?.youtube_api_key ? 
                      'Enter a search term above to find music from YouTube' :
                      'YouTube API key not configured. Contact your administrator.'
                    }
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="queue" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Current Queue
                </CardTitle>
                <CardDescription>
                  {queue.length} tracks in queue
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  {queue.length === 0 ? (
                    <div className="text-center py-12">
                      <Music className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium mb-2">Queue is Empty</h3>
                      <p className="text-muted-foreground">
                        Search for music and add tracks to get started
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {queue.map((item, index) => (
                        <Card key={item.id} className={index === 0 ? 'border-primary' : ''}>
                          <CardContent className="p-4">
                            <div className="flex items-center gap-4">
                              <Badge variant={index === 0 ? 'default' : 'outline'}>
                                {index === 0 ? 'Now Playing' : `#${item.position + 1}`}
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
                                <h4 className="text-sm font-medium truncate">{item.track.title}</h4>
                                <p className="text-xs text-muted-foreground truncate">{item.track.artist}</p>
                                <p className="text-xs text-muted-foreground">
                                  Added {new Date(item.added_at).toLocaleTimeString()}
                                </p>
                              </div>
                              
                              <Badge variant={
                                item.priority === 'urgent' ? 'destructive' :
                                item.priority === 'high' ? 'default' : 'secondary'
                              }>
                                {item.priority}
                              </Badge>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="playlists" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="h-5 w-5" />
                    My Playlists
                  </CardTitle>
                  <CardDescription>
                    {playlists.filter(p => p.owner_id === user?.id).length} personal playlists
                  </CardDescription>
                </div>
                
                {user && (
                  <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        New Playlist
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New Playlist</DialogTitle>
                        <DialogDescription>
                          Create a new playlist to organize your favorite tracks
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="playlist-name">Playlist Name</Label>
                          <Input
                            id="playlist-name"
                            placeholder="My Awesome Playlist"
                            value={newPlaylistName}
                            onChange={(e) => setNewPlaylistName(e.target.value)}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            onClick={createPlaylist}
                            disabled={isLoading || !newPlaylistName.trim()}
                            className="flex-1"
                          >
                            {isLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <Plus className="h-4 w-4 mr-2" />
                            )}
                            Create
                          </Button>
                          <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  {playlists.length === 0 ? (
                    <div className="text-center py-12">
                      <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Playlists Yet</h3>
                      <p className="text-muted-foreground">
                        {user ? 'Create your first playlist to get started' : 'Sign in to create playlists'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {playlists.map((playlist) => (
                        <Card 
                          key={playlist.id} 
                          className="cursor-pointer hover:bg-accent transition-colors"
                          onClick={() => setSelectedPlaylist(playlist)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="font-medium">{playlist.name}</h4>
                                <p className="text-sm text-muted-foreground">
                                  {playlist.tracks.length} tracks
                                </p>
                                {playlist.description && (
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {playlist.description}
                                  </p>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-2">
                                {playlist.is_public && (
                                  <Badge variant="outline">
                                    <Share className="h-3 w-3 mr-1" />
                                    Public
                                  </Badge>
                                )}
                                <Button size="sm" variant="outline">
                                  <Play className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Playlist Detail Dialog */}
            {selectedPlaylist && (
              <Dialog open={!!selectedPlaylist} onOpenChange={() => setSelectedPlaylist(null)}>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>{selectedPlaylist.name}</DialogTitle>
                    <DialogDescription>
                      {selectedPlaylist.tracks.length} tracks • Created {new Date(selectedPlaylist.created_at).toLocaleDateString()}
                    </DialogDescription>
                  </DialogHeader>
                  
                  <ScrollArea className="h-96 mt-4">
                    {selectedPlaylist.tracks.length === 0 ? (
                      <div className="text-center py-8">
                        <Music className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-muted-foreground">This playlist is empty</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {selectedPlaylist.tracks.map((track) => (
                          <TrackCard key={track.id} track={track} />
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </DialogContent>
              </Dialog>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
