import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Alert, AlertDescription } from './ui/alert';
import { Switch } from './ui/switch';
import { 
  Heart, 
  Plus, 
  Search, 
  Music, 
  Play, 
  Shuffle,
  Share,
  Download,
  Upload,
  Edit,
  Trash2,
  Star,
  Clock,
  Users,
  Globe,
  Lock,
  MoreVertical
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { djamms } from '../utils/djamms-client';
import type { Playlist, Track, User } from '../types/djamms';

interface PlaylistManagerProps {
  user: User | null;
  onTrackSelect?: (track: Track) => void;
  className?: string;
}

export function PlaylistManager({ user, onTrackSelect, className }: PlaylistManagerProps) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  
  // Form states
  const [playlistForm, setPlaylistForm] = useState({
    name: '',
    description: '',
    is_public: false
  });

  useEffect(() => {
    loadPlaylists();
  }, []);

  const loadPlaylists = async () => {
    try {
      const playlistsData = await djamms.getPlaylists();
      setPlaylists(playlistsData);
    } catch (err) {
      console.error('Failed to load playlists:', err);
      setError('Failed to load playlists');
    }
  };

  const createPlaylist = async () => {
    if (!user || !playlistForm.name.trim()) return;
    
    setIsLoading(true);
    try {
      const result = await djamms.createPlaylist(
        playlistForm.name,
        playlistForm.description,
        playlistForm.is_public
      );
      
      if (result.success) {
        setPlaylists(prev => [...prev, result.playlist]);
        setPlaylistForm({ name: '', description: '', is_public: false });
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

  const deletePlaylist = async (playlistId: string) => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      // This would be a delete endpoint
      setPlaylists(prev => prev.filter(p => p.id !== playlistId));
      if (selectedPlaylist?.id === playlistId) {
        setSelectedPlaylist(null);
      }
    } catch (err) {
      setError('Failed to delete playlist');
    } finally {
      setIsLoading(false);
    }
  };

  const addToQueue = async (track: Track, priority: 'normal' | 'high' = 'normal') => {
    try {
      const result = await djamms.addToQueue(track, priority);
      if (!result.success) {
        setError(result.error || 'Failed to add track to queue');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add track to queue');
    }
  };

  const playPlaylist = async (playlist: Playlist) => {
    if (playlist.tracks.length === 0) {
      setError('Playlist is empty');
      return;
    }

    try {
      // Add all tracks to queue with slight delay between each
      for (let i = 0; i < playlist.tracks.length; i++) {
        const priority = i === 0 ? 'high' : 'normal';
        await addToQueue(playlist.tracks[i], priority);
        
        // Small delay to maintain order
        if (i < playlist.tracks.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    } catch (err) {
      setError('Failed to play playlist');
    }
  };

  const shufflePlaylist = async (playlist: Playlist) => {
    if (playlist.tracks.length === 0) {
      setError('Playlist is empty');
      return;
    }

    try {
      // Shuffle the tracks array
      const shuffled = [...playlist.tracks].sort(() => Math.random() - 0.5);
      
      // Add shuffled tracks to queue
      for (let i = 0; i < shuffled.length; i++) {
        const priority = i === 0 ? 'high' : 'normal';
        await addToQueue(shuffled[i], priority);
        
        if (i < shuffled.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    } catch (err) {
      setError('Failed to shuffle playlist');
    }
  };

  const exportPlaylist = (playlist: Playlist) => {
    const exportData = {
      name: playlist.name,
      description: playlist.description,
      tracks: playlist.tracks.map(track => ({
        title: track.title,
        artist: track.artist,
        youtube_id: track.youtube_id,
        spotify_id: track.spotify_id,
        duration: track.duration
      })),
      exported_at: new Date().toISOString(),
      exported_by: user?.name || 'Unknown'
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${playlist.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_playlist.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredPlaylists = playlists.filter(playlist =>
    playlist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    playlist.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const myPlaylists = filteredPlaylists.filter(p => p.owner_id === user?.id);
  const publicPlaylists = filteredPlaylists.filter(p => p.is_public && p.owner_id !== user?.id);

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getPlaylistDuration = (playlist: Playlist) => {
    return playlist.tracks.reduce((total, track) => total + (track.duration || 180), 0);
  };

  return (
    <div className={className}>
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Playlist List */}
        <div className="lg:w-1/2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="h-5 w-5" />
                    Playlists
                  </CardTitle>
                  <CardDescription>
                    Manage your music collections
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
                            value={playlistForm.name}
                            onChange={(e) => setPlaylistForm(prev => ({ ...prev, name: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="playlist-description">Description (Optional)</Label>
                          <Textarea
                            id="playlist-description"
                            placeholder="Describe your playlist..."
                            value={playlistForm.description}
                            onChange={(e) => setPlaylistForm(prev => ({ ...prev, description: e.target.value }))}
                            rows={3}
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="playlist-public"
                            checked={playlistForm.is_public}
                            onCheckedChange={(checked) => setPlaylistForm(prev => ({ ...prev, is_public: checked }))}
                          />
                          <Label htmlFor="playlist-public" className="flex items-center gap-2">
                            {playlistForm.is_public ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                            {playlistForm.is_public ? 'Public' : 'Private'}
                          </Label>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            onClick={createPlaylist}
                            disabled={isLoading || !playlistForm.name.trim()}
                            className="flex-1"
                          >
                            Create Playlist
                          </Button>
                          <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search playlists..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {error && (
                <div className="p-4">
                  <Alert>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                </div>
              )}

              <Tabs defaultValue="my-playlists" className="w-full">
                <TabsList className="w-full justify-start px-4">
                  <TabsTrigger value="my-playlists">My Playlists ({myPlaylists.length})</TabsTrigger>
                  <TabsTrigger value="public-playlists">Public ({publicPlaylists.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="my-playlists" className="mt-0">
                  <ScrollArea className="h-96">
                    {myPlaylists.length === 0 ? (
                      <div className="flex flex-col items-center justify-center p-8 text-center">
                        <Heart className="h-8 w-8 text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">
                          {user ? 'No playlists yet. Create your first one!' : 'Sign in to create playlists'}
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y">
                        {myPlaylists.map((playlist) => (
                          <div
                            key={playlist.id}
                            className={`p-4 hover:bg-accent cursor-pointer transition-colors ${
                              selectedPlaylist?.id === playlist.id ? 'bg-accent' : ''
                            }`}
                            onClick={() => setSelectedPlaylist(playlist)}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium truncate">{playlist.name}</h4>
                                <p className="text-sm text-muted-foreground truncate">
                                  {playlist.tracks.length} tracks • {formatDuration(getPlaylistDuration(playlist))}
                                </p>
                                {playlist.description && (
                                  <p className="text-xs text-muted-foreground mt-1 truncate">
                                    {playlist.description}
                                  </p>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-2">
                                {playlist.is_public && (
                                  <Badge variant="outline">
                                    <Globe className="h-3 w-3 mr-1" />
                                    Public
                                  </Badge>
                                )}
                                
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => playPlaylist(playlist)}>
                                      <Play className="h-4 w-4 mr-2" />
                                      Play
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => shufflePlaylist(playlist)}>
                                      <Shuffle className="h-4 w-4 mr-2" />
                                      Shuffle
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => exportPlaylist(playlist)}>
                                      <Download className="h-4 w-4 mr-2" />
                                      Export
                                    </DropdownMenuItem>
                                    <Separator />
                                    <DropdownMenuItem 
                                      onClick={() => deletePlaylist(playlist.id)}
                                      className="text-destructive"
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="public-playlists" className="mt-0">
                  <ScrollArea className="h-96">
                    {publicPlaylists.length === 0 ? (
                      <div className="flex flex-col items-center justify-center p-8 text-center">
                        <Users className="h-8 w-8 text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">No public playlists available</p>
                      </div>
                    ) : (
                      <div className="divide-y">
                        {publicPlaylists.map((playlist) => (
                          <div
                            key={playlist.id}
                            className={`p-4 hover:bg-accent cursor-pointer transition-colors ${
                              selectedPlaylist?.id === playlist.id ? 'bg-accent' : ''
                            }`}
                            onClick={() => setSelectedPlaylist(playlist)}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium truncate">{playlist.name}</h4>
                                <p className="text-sm text-muted-foreground truncate">
                                  {playlist.tracks.length} tracks • {formatDuration(getPlaylistDuration(playlist))}
                                </p>
                                {playlist.description && (
                                  <p className="text-xs text-muted-foreground mt-1 truncate">
                                    {playlist.description}
                                  </p>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    playPlaylist(playlist);
                                  }}
                                >
                                  <Play className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Playlist Details */}
        <div className="lg:w-1/2">
          {selectedPlaylist ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Music className="h-5 w-5" />
                      {selectedPlaylist.name}
                    </CardTitle>
                    <CardDescription>
                      {selectedPlaylist.tracks.length} tracks • {formatDuration(getPlaylistDuration(selectedPlaylist))}
                    </CardDescription>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => playPlaylist(selectedPlaylist)}
                      disabled={selectedPlaylist.tracks.length === 0}
                    >
                      <Play className="h-4 w-4 mr-2" />
                      Play All
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => shufflePlaylist(selectedPlaylist)}
                      disabled={selectedPlaylist.tracks.length === 0}
                    >
                      <Shuffle className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {selectedPlaylist.description && (
                  <p className="text-sm text-muted-foreground">{selectedPlaylist.description}</p>
                )}
              </CardHeader>

              <CardContent className="p-0">
                <ScrollArea className="h-96">
                  {selectedPlaylist.tracks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-8 text-center">
                      <Music className="h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-muted-foreground">This playlist is empty</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {selectedPlaylist.tracks.map((track, index) => (
                        <div
                          key={track.id}
                          className="p-4 hover:bg-accent/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="text-sm text-muted-foreground min-w-8 text-center">
                              {index + 1}
                            </div>
                            
                            {track.thumbnail ? (
                              <img 
                                src={track.thumbnail}
                                alt={track.title}
                                className="w-10 h-10 rounded object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                                <Music className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                            
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium truncate">{track.title}</h4>
                              <p className="text-sm text-muted-foreground truncate">{track.artist}</p>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {Math.floor((track.duration || 180) / 60)}:{((track.duration || 180) % 60).toString().padStart(2, '0')}
                              </span>
                              
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => addToQueue(track)}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <Heart className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Select a Playlist</h3>
                <p className="text-muted-foreground">
                  Choose a playlist from the left to view its contents
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}