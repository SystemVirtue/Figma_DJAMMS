import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { Alert, AlertDescription } from './components/ui/alert';
import { Loader2, Music, Users, Settings, Monitor, Headphones, Wifi, Layout } from 'lucide-react';
import { djamms } from './utils/djamms-client';
import { AdminBrowser } from './components/AdminBrowser';
import { UserConsole } from './components/UserConsole';
import { Kiosk } from './components/Kiosk';
import { PlayerUI } from './components/PlayerUI';
import { AuthComponent } from './components/AuthComponent';
import { QueueManager } from './components/QueueManager';
import { PlaylistManager } from './components/PlaylistManager';
import { PlayerWindow } from './components/PlayerWindow';
import type { ClientType, SystemConfig, User, HardwareStatus } from './types/djamms';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeClient, setActiveClient] = useState<ClientType>('AdminBrowser');
  const [systemConfig, setSystemConfig] = useState<SystemConfig | null>(null);
  const [hardwareStatus, setHardwareStatus] = useState<HardwareStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPlayerExpanded, setIsPlayerExpanded] = useState(false);

  // Initialize system on mount
  useEffect(() => {
    initializeApplication();
  }, []);

  // Listen for hardware status updates
  useEffect(() => {
    const handleHardwareStatus = (status: HardwareStatus) => {
      setHardwareStatus(status);
    };

    djamms.on('hardware:status', handleHardwareStatus);
    
    // Poll hardware status every 5 seconds
    const statusInterval = setInterval(async () => {
      const status = await djamms.getHardwareStatus();
      if (status) {
        setHardwareStatus(status);
      }
    }, 5000);

    return () => {
      djamms.off('hardware:status', handleHardwareStatus);
      clearInterval(statusInterval);
    };
  }, []);

  const initializeApplication = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Check if user is already signed in
      const sessionResult = await djamms.getSession();
      if (sessionResult.success && sessionResult.user) {
        setCurrentUser(sessionResult.user as User);
      }

      // Get system configuration
      let config = await djamms.getConfig();
      
      // If no config exists, initialize the system
      if (!config || !config.initialized) {
        console.log('Initializing DJAMMS system...');
        const initResult = await djamms.initializeSystem();
        
        if (!initResult.success) {
          throw new Error(initResult.error || 'Failed to initialize system');
        }
        
        config = initResult.config;
      }
      
      setSystemConfig(config);
      setIsInitialized(true);

      // Get initial hardware status
      const status = await djamms.getHardwareStatus();
      if (status) {
        setHardwareStatus(status);
      }

      // Register session
      await djamms.registerSession(activeClient);

    } catch (err) {
      console.error('Application initialization error:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize application');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async (user: User) => {
    setCurrentUser(user);
    await djamms.registerSession(activeClient);
  };

  const handleSignOut = async () => {
    const result = await djamms.signOut();
    if (result.success) {
      setCurrentUser(null);
    }
  };

  const handleClientSwitch = async (clientType: ClientType) => {
    setActiveClient(clientType);
    if (currentUser) {
      await djamms.registerSession(clientType);
    }
  };

  if (isLoading) {
    return (
      <div className="size-full flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          <div className="space-y-2">
            <h2 className="text-lg">Initializing DJAMMS</h2>
            <p className="text-sm text-muted-foreground">
              Digital Jukebox & Media Management System
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="size-full flex items-center justify-center p-6 bg-background">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Music className="h-5 w-5" />
              DJAMMS Error
            </CardTitle>
            <CardDescription>System initialization failed</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <Button onClick={initializeApplication} className="w-full">
              Retry Initialization
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isInitialized) {
    return (
      <div className="size-full flex items-center justify-center p-6 bg-background">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Music className="h-5 w-5" />
              DJAMMS Setup
            </CardTitle>
            <CardDescription>System requires initialization</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={initializeApplication} className="w-full">
              Initialize System
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Full-screen player mode
  if (isPlayerExpanded) {
    return (
      <PlayerWindow
        hardwareStatus={hardwareStatus}
        isExpanded={true}
        onToggleExpanded={() => setIsPlayerExpanded(false)}
        className="h-screen"
      />
    );
  }

  return (
    <div className="size-full flex flex-col bg-background">
      {/* Header with system status */}
      <header className="border-b bg-card">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Music className="h-6 w-6" />
              <h1 className="text-xl">DJAMMS</h1>
            </div>
            
            <div className="flex items-center gap-2">
              <Badge variant={hardwareStatus?.hardware_connected ? 'default' : 'secondary'}>
                <Wifi className={`h-3 w-3 mr-1 ${hardwareStatus?.hardware_connected ? '' : 'opacity-50'}`} />
                {hardwareStatus?.hardware_connected ? 'Connected' : 'Offline'}
              </Badge>
              
              {hardwareStatus && (
                <Badge variant="outline">
                  <Headphones className="h-3 w-3 mr-1" />
                  {hardwareStatus.player_state}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlayerExpanded(true)}
              className="hidden lg:flex"
            >
              <Layout className="h-4 w-4 mr-2" />
              Full Player
            </Button>

            {currentUser ? (
              <div className="flex items-center gap-3">
                <span className="text-sm">
                  {currentUser.name} ({currentUser.role})
                </span>
                <Button variant="outline" size="sm" onClick={handleSignOut}>
                  Sign Out
                </Button>
              </div>
            ) : (
              <AuthComponent onSignIn={handleSignIn} />
            )}
          </div>
        </div>
      </header>

      {/* Client selector tabs */}
      <div className="border-b bg-card">
        <div className="px-4">
          <Tabs value={activeClient} onValueChange={(value) => handleClientSwitch(value as ClientType)}>
            <TabsList className="grid w-full max-w-md grid-cols-4">
              <TabsTrigger value="AdminBrowser" className="flex items-center gap-1">
                <Settings className="h-3 w-3" />
                Admin
              </TabsTrigger>
              <TabsTrigger value="UserConsole" className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                Console
              </TabsTrigger>
              <TabsTrigger value="Kiosk" className="flex items-center gap-1">
                <Monitor className="h-3 w-3" />
                Kiosk
              </TabsTrigger>
              <TabsTrigger value="PlayerUI" className="flex items-center gap-1">
                <Music className="h-3 w-3" />
                Player
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Main content area */}
      <main className="flex-1 overflow-hidden flex flex-col">
        <div className="flex-1">
          <Tabs value={activeClient} className="h-full">
            <TabsContent value="AdminBrowser" className="h-full m-0 p-0">
              <div className="h-full flex flex-col lg:flex-row">
                <div className="flex-1 p-6">
                  <AdminBrowser 
                    user={currentUser} 
                    systemConfig={systemConfig}
                    hardwareStatus={hardwareStatus}
                    onConfigUpdate={setSystemConfig}
                  />
                </div>
                <div className="lg:w-1/3 border-l p-6">
                  <QueueManager user={currentUser} isAdmin={currentUser?.role === 'admin'} />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="UserConsole" className="h-full m-0 p-0">
              <div className="h-full grid grid-cols-1 lg:grid-cols-2">
                <div className="p-6 border-r">
                  <UserConsole 
                    user={currentUser}
                    systemConfig={systemConfig}
                  />
                </div>
                <div className="p-6">
                  <Tabs defaultValue="queue" className="h-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="queue">Queue</TabsTrigger>
                      <TabsTrigger value="playlists">Playlists</TabsTrigger>
                    </TabsList>
                    <TabsContent value="queue" className="mt-6">
                      <QueueManager user={currentUser} />
                    </TabsContent>
                    <TabsContent value="playlists" className="mt-6">
                      <PlaylistManager user={currentUser} />
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="Kiosk" className="h-full m-0 p-0">
              <Kiosk 
                systemConfig={systemConfig}
                hardwareStatus={hardwareStatus}
              />
            </TabsContent>
            
            <TabsContent value="PlayerUI" className="h-full m-0 p-0">
              <PlayerUI 
                hardwareStatus={hardwareStatus}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* Compact Player Footer */}
        <div className="border-t bg-card/50 backdrop-blur">
          <PlayerWindow
            hardwareStatus={hardwareStatus}
            isExpanded={false}
            onToggleExpanded={() => setIsPlayerExpanded(true)}
          />
        </div>
      </main>
    </div>
  );
}