import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { 
  Settings, 
  Activity, 
  HardDrive, 
  Wifi, 
  Play, 
  Pause, 
  Square, 
  SkipForward, 
  Volume2,
  Monitor,
  Users,
  Music,
  Cloud,
  Zap,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { djamms } from '../utils/djamms-client';
import type { User, SystemConfig, HardwareStatus, QueueItem, Playlist } from '../types/djamms';

interface AdminBrowserProps {
  user: User | null;
  systemConfig: SystemConfig | null;
  hardwareStatus: HardwareStatus | null;
  onConfigUpdate: (config: SystemConfig) => void;
}

export function AdminBrowser({ user, systemConfig, hardwareStatus, onConfigUpdate }: AdminBrowserProps) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configForm, setConfigForm] = useState<Partial<SystemConfig>>({});

  // Initialize component data
  useEffect(() => {
    loadData();
    
    // Set up polling for real-time updates
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (systemConfig) {
      setConfigForm(systemConfig);
    }
  }, [systemConfig]);

  const loadData = async () => {
    try {
      const [queueData, playlistsData] = await Promise.all([
        djamms.getQueue(),
        djamms.getPlaylists()
      ]);
      
      setQueue(queueData);
      setPlaylists(playlistsData);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    }
  };

  const handleConfigUpdate = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await djamms.updateConfig(configForm);
      
      if (result.success) {
        onConfigUpdate(result.config);
        setError(null);
      } else {
        setError(result.error || 'Configuration update failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Configuration update failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleHardwareCommand = async (command: string, data?: any) => {
    setIsLoading(true);
    
    try {
      const result = await djamms.sendHardwareCommand(command, data);
      
      if (!result.success) {
        setError(result.error || `Hardware command '${command}' failed`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Hardware command '${command}' failed`);
    } finally {
      setIsLoading(false);
    }
  };

  const clearQueue = async () => {
    setIsLoading(true);
    
    try {
      const result = await djamms.clearQueue();
      
      if (result.success) {
        setQueue([]);
      } else {
        setError(result.error || 'Failed to clear queue');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear queue');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="h-full flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              Admin privileges required to access this interface
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl">System Administration</h2>
            <p className="text-muted-foreground">
              Manage DJAMMS system configuration and monitor operation
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant={hardwareStatus?.hardware_connected ? 'default' : 'destructive'}>
              <Activity className="h-3 w-3 mr-1" />
              System {hardwareStatus?.hardware_connected ? 'Online' : 'Offline'}
            </Badge>
          </div>
        </div>

        {error && (
          <Alert className="mb-4">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>

      <div className="flex-1 px-6 pb-6">
        <Tabs defaultValue="dashboard" className="h-full">
          <TabsList className="mb-6">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="hardware">Hardware Control</TabsTrigger>
            <TabsTrigger value="queue">Queue Management</TabsTrigger>
            <TabsTrigger value="config">Configuration</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="h-full space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {/* System Status Cards */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm">Hardware Status</CardTitle>
                  <Monitor className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">
                    {hardwareStatus?.hardware_connected ? (
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    ) : (
                      <XCircle className="h-8 w-8 text-red-500" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Player: {hardwareStatus?.player_state || 'Unknown'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm">Queue Length</CardTitle>
                  <Music className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">{queue.length}</div>
                  <p className="text-xs text-muted-foreground">
                    tracks in queue
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm">Playlists</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">{playlists.length}</div>
                  <p className="text-xs text-muted-foreground">
                    total playlists
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm">Cloud Sync</CardTitle>
                  <Cloud className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">
                    {systemConfig?.cloud_sync_enabled ? (
                      <Wifi className="h-8 w-8 text-green-500" />
                    ) : (
                      <XCircle className="h-8 w-8 text-gray-400" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {systemConfig?.cloud_sync_enabled ? 'Active' : 'Disabled'}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Current Queue Overview */}
            <Card>
              <CardHeader>
                <CardTitle>Current Queue</CardTitle>
                <CardDescription>Currently queued tracks</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-48">
                  {queue.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">No tracks in queue</p>
                  ) : (
                    <div className="space-y-2">
                      {queue.slice(0, 10).map((item) => (
                        <div key={item.id} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="text-xs">
                              {item.position + 1}
                            </Badge>
                            <div>
                              <p className="text-sm">{item.track.title}</p>
                              <p className="text-xs text-muted-foreground">{item.track.artist}</p>
                            </div>
                          </div>
                          <Badge variant={
                            item.priority === 'urgent' ? 'destructive' :
                            item.priority === 'high' ? 'default' : 'secondary'
                          }>
                            {item.priority}
                          </Badge>
                        </div>
                      ))}
                      {queue.length > 10 && (
                        <p className="text-xs text-muted-foreground text-center py-2">
                          ... and {queue.length - 10} more tracks
                        </p>
                      )}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="hardware" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Hardware Control Panel</CardTitle>
                <CardDescription>Control the jukebox hardware directly</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Player Controls */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">Player Controls</Label>
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => handleHardwareCommand('play')}
                      disabled={isLoading}
                      variant={hardwareStatus?.player_state === 'playing' ? 'default' : 'outline'}
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={() => handleHardwareCommand('pause')}
                      disabled={isLoading}
                      variant={hardwareStatus?.player_state === 'paused' ? 'default' : 'outline'}
                    >
                      <Pause className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={() => handleHardwareCommand('stop')}
                      disabled={isLoading}
                      variant={hardwareStatus?.player_state === 'stopped' ? 'default' : 'outline'}
                    >
                      <Square className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={() => handleHardwareCommand('skip')}
                      disabled={isLoading}
                    >
                      <SkipForward className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Volume Control */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">Volume Control</Label>
                  <div className="flex items-center gap-4">
                    <Volume2 className="h-4 w-4" />
                    <div className="flex-1 max-w-xs">
                      <Input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={hardwareStatus?.volume || 0.7}
                        onChange={(e) => {
                          const volume = parseFloat(e.target.value);
                          handleHardwareCommand('volume', { level: volume });
                        }}
                        className="w-full"
                      />
                    </div>
                    <span className="text-sm text-muted-foreground min-w-8">
                      {Math.round((hardwareStatus?.volume || 0.7) * 100)}%
                    </span>
                  </div>
                </div>

                {/* Hardware Status */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">Hardware Status</Label>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="flex items-center justify-between p-3 border rounded">
                      <span className="text-sm">Connection</span>
                      <Badge variant={hardwareStatus?.hardware_connected ? 'default' : 'destructive'}>
                        {hardwareStatus?.hardware_connected ? 'Connected' : 'Disconnected'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded">
                      <span className="text-sm">Player State</span>
                      <Badge variant="outline">
                        {hardwareStatus?.player_state || 'Unknown'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded">
                      <span className="text-sm">Queue Position</span>
                      <Badge variant="outline">
                        {hardwareStatus?.queue_position || 0} of {queue.length}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded">
                      <span className="text-sm">Last Updated</span>
                      <span className="text-xs text-muted-foreground">
                        {hardwareStatus?.last_updated ? 
                          new Date(hardwareStatus.last_updated).toLocaleTimeString() : 
                          'Never'
                        }
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="queue" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Queue Management</CardTitle>
                  <CardDescription>Manage the current playback queue</CardDescription>
                </div>
                <Button 
                  onClick={clearQueue}
                  disabled={isLoading || queue.length === 0}
                  variant="destructive"
                >
                  Clear Queue
                </Button>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  {queue.length === 0 ? (
                    <div className="text-center py-12">
                      <Music className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No tracks in queue</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {queue.map((item) => (
                        <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center gap-4">
                            <Badge variant="outline" className="text-xs min-w-8 text-center">
                              {item.position + 1}
                            </Badge>
                            <div className="flex-1">
                              <h4 className="text-sm font-medium">{item.track.title}</h4>
                              <p className="text-xs text-muted-foreground">{item.track.artist}</p>
                              <p className="text-xs text-muted-foreground">
                                Added {new Date(item.added_at).toLocaleTimeString()}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <Badge variant={
                              item.priority === 'urgent' ? 'destructive' :
                              item.priority === 'high' ? 'default' : 'secondary'
                            }>
                              {item.priority}
                            </Badge>
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => djamms.removeFromQueue(item.id)}
                              disabled={isLoading}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="config" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>System Configuration</CardTitle>
                <CardDescription>Configure DJAMMS system settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-6">
                  {/* Hardware Settings */}
                  <div className="space-y-4">
                    <Label className="text-sm font-medium">Hardware Settings</Label>
                    <div className="grid gap-4 pl-4 border-l-2 border-muted">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="hardware-enabled">Hardware Control</Label>
                          <p className="text-xs text-muted-foreground">
                            Enable physical jukebox hardware integration
                          </p>
                        </div>
                        <Switch
                          id="hardware-enabled"
                          checked={configForm.hardware_enabled || false}
                          onCheckedChange={(checked) => 
                            setConfigForm(prev => ({ ...prev, hardware_enabled: checked }))
                          }
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="auto-play">Auto-play</Label>
                          <p className="text-xs text-muted-foreground">
                            Automatically play next track in queue
                          </p>
                        </div>
                        <Switch
                          id="auto-play"
                          checked={configForm.auto_play || false}
                          onCheckedChange={(checked) => 
                            setConfigForm(prev => ({ ...prev, auto_play: checked }))
                          }
                        />
                      </div>
                    </div>
                  </div>

                  {/* Cloud Settings */}
                  <div className="space-y-4">
                    <Label className="text-sm font-medium">Cloud Settings</Label>
                    <div className="grid gap-4 pl-4 border-l-2 border-muted">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="cloud-sync">Cloud Synchronization</Label>
                          <p className="text-xs text-muted-foreground">
                            Sync data with cloud backup and remote access
                          </p>
                        </div>
                        <Switch
                          id="cloud-sync"
                          checked={configForm.cloud_sync_enabled || false}
                          onCheckedChange={(checked) => 
                            setConfigForm(prev => ({ ...prev, cloud_sync_enabled: checked }))
                          }
                        />
                      </div>
                    </div>
                  </div>

                  {/* Queue Settings */}
                  <div className="space-y-4">
                    <Label className="text-sm font-medium">Queue Settings</Label>
                    <div className="grid gap-4 pl-4 border-l-2 border-muted">
                      <div className="space-y-2">
                        <Label htmlFor="max-queue-size">Maximum Queue Size</Label>
                        <Input
                          id="max-queue-size"
                          type="number"
                          min="1"
                          max="500"
                          value={configForm.max_queue_size || 50}
                          onChange={(e) => 
                            setConfigForm(prev => ({ 
                              ...prev, 
                              max_queue_size: parseInt(e.target.value) || 50 
                            }))
                          }
                          className="max-w-32"
                        />
                        <p className="text-xs text-muted-foreground">
                          Maximum number of tracks allowed in queue
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="default-volume">Default Volume</Label>
                        <div className="flex items-center gap-4 max-w-md">
                          <Input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={configForm.volume_default || 0.7}
                            onChange={(e) => 
                              setConfigForm(prev => ({ 
                                ...prev, 
                                volume_default: parseFloat(e.target.value) 
                              }))
                            }
                            className="flex-1"
                          />
                          <span className="text-sm min-w-8">
                            {Math.round((configForm.volume_default || 0.7) * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* API Keys */}
                  <div className="space-y-4">
                    <Label className="text-sm font-medium">API Configuration</Label>
                    <div className="grid gap-4 pl-4 border-l-2 border-muted">
                      <div className="space-y-2">
                        <Label htmlFor="youtube-key">YouTube API Key</Label>
                        <Input
                          id="youtube-key"
                          type="password"
                          placeholder="Enter YouTube API key"
                          value={configForm.youtube_api_key || ''}
                          onChange={(e) => 
                            setConfigForm(prev => ({ 
                              ...prev, 
                              youtube_api_key: e.target.value 
                            }))
                          }
                        />
                        <p className="text-xs text-muted-foreground">
                          Required for YouTube music search and playback
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="spotify-id">Spotify Client ID</Label>
                        <Input
                          id="spotify-id"
                          type="text"
                          placeholder="Enter Spotify Client ID"
                          value={configForm.spotify_client_id || ''}
                          onChange={(e) => 
                            setConfigForm(prev => ({ 
                              ...prev, 
                              spotify_client_id: e.target.value 
                            }))
                          }
                        />
                        <p className="text-xs text-muted-foreground">
                          Optional: For Spotify integration
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />
                
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Configuration changes will be applied immediately
                  </p>
                  <Button onClick={handleConfigUpdate} disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Zap className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Settings className="mr-2 h-4 w-4" />
                        Update Configuration
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}