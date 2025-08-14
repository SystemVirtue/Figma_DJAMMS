import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './supabase/info';
import type { 
  ClientType, 
  SystemConfig, 
  QueueItem, 
  Playlist, 
  Track, 
  HardwareStatus,
  WebSocketEvents 
} from '../types/djamms';

export class DJAMMSClient {
  private supabase;
  private serverUrl: string;
  private accessToken: string | null = null;
  private eventListeners: Map<string, Function[]> = new Map();

  constructor() {
    this.supabase = createClient(
      `https://${projectId}.supabase.co`,
      publicAnonKey
    );
    this.serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-4d0696b7`;
  }

  // Authentication methods
  async signIn(email: string, password: string) {
    try {
      const { data, error } = await this.supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      this.accessToken = data.session?.access_token || null;

      // Map Supabase user to our User type
      const user = data.user ? {
        id: data.user.id,
        email: data.user.email!,
        name: data.user.user_metadata?.name || data.user.email!.split('@')[0],
        role: data.user.user_metadata?.role || 'user',
        created_at: data.user.created_at || new Date().toISOString(),
        metadata: data.user.user_metadata,
        preferences: data.user.user_metadata?.preferences || {
          auto_queue: false,
          preferred_volume: 0.7,
          favorite_genres: [],
          notification_settings: {
            track_start: true,
            queue_updates: true,
            system_alerts: false
          }
        }
      } : null;

      return { success: true, user };
    } catch (error: any) {
      console.error('Sign in error:', error);
      return { success: false, error: error.message || 'Sign in failed' };
    }
  }

  async signUp(email: string, password: string, name: string) {
    try {
      const response = await fetch(`${this.serverUrl}/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({ email, password, name })
      });
      
      // Check if response is ok first
      if (!response.ok) {
        // Try to parse error response, but handle cases where it's not JSON
        let errorMessage = `Request failed with status ${response.status}`;
        
        try {
          const errorText = await response.text();
          if (errorText) {
            try {
              const errorData = JSON.parse(errorText);
              errorMessage = errorData.error || errorMessage;
            } catch {
              // Response is not JSON, use the text as error
              errorMessage = errorText || errorMessage;
            }
          }
        } catch {
          // Can't read response text
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        
        throw new Error(errorMessage);
      }
      
      // Parse successful response
      const responseText = await response.text();
      if (!responseText) {
        throw new Error('Empty response from server');
      }
      
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('JSON Parse Error:', parseError);
        console.error('Response text:', responseText);
        throw new Error('Invalid response format from server');
      }
      
      return { success: true, user: result.user };
    } catch (error: any) {
      console.error('Sign up error:', error);
      return { success: false, error: error.message || 'Sign up failed' };
    }
  }

  async signOut() {
    try {
      await this.supabase.auth.signOut();
      this.accessToken = null;
      return { success: true };
    } catch (error: any) {
      console.error('Sign out error:', error);
      return { success: false, error: error.message || 'Sign out failed' };
    }
  }

  async getSession() {
    try {
      const { data: { session }, error } = await this.supabase.auth.getSession();
      if (error) throw error;

      this.accessToken = session?.access_token || null;

      // Map Supabase user to our User type
      const user = session?.user ? {
        id: session.user.id,
        email: session.user.email!,
        name: session.user.user_metadata?.name || session.user.email!.split('@')[0],
        role: session.user.user_metadata?.role || 'user',
        created_at: session.user.created_at || new Date().toISOString(),
        metadata: session.user.user_metadata,
        preferences: session.user.user_metadata?.preferences || {
          auto_queue: false,
          preferred_volume: 0.7,
          favorite_genres: [],
          notification_settings: {
            track_start: true,
            queue_updates: true,
            system_alerts: false
          }
        }
      } : null;

      return { success: true, session, user };
    } catch (error: any) {
      console.error('Get session error:', error);
      return { success: false, error: error.message || 'Session retrieval failed' };
    }
  }

  // Helper method to handle fetch responses consistently
  private async handleResponse(response: Response) {
    if (!response.ok) {
      let errorMessage = `Request failed with status ${response.status}`;
      
      try {
        const errorText = await response.text();
        if (errorText) {
          try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.error || errorMessage;
          } catch {
            errorMessage = errorText || errorMessage;
          }
        }
      } catch {
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
      
      throw new Error(errorMessage);
    }

    const responseText = await response.text();
    if (!responseText) {
      return null;
    }

    try {
      return JSON.parse(responseText);
    } catch (parseError) {
      console.error('JSON Parse Error:', parseError);
      console.error('Response text:', responseText);
      throw new Error('Invalid response format from server');
    }
  }

  // System methods
  async initializeSystem() {
    try {
      const response = await fetch(`${this.serverUrl}/init`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      
      const result = await this.handleResponse(response);
      return { success: true, config: result.config };
    } catch (error: any) {
      console.error('System initialization error:', error);
      return { success: false, error: error.message || 'System initialization failed' };
    }
  }

  async getConfig(): Promise<SystemConfig | null> {
    try {
      const response = await fetch(`${this.serverUrl}/config`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      
      return await this.handleResponse(response);
    } catch (error: any) {
      console.error('Get config error:', error);
      return null;
    }
  }

  async updateConfig(updates: Partial<SystemConfig>) {
    try {
      const response = await fetch(`${this.serverUrl}/config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.accessToken}`
        },
        body: JSON.stringify(updates)
      });
      
      const result = await this.handleResponse(response);
      return { success: true, config: result.config };
    } catch (error: any) {
      console.error('Update config error:', error);
      return { success: false, error: error.message || 'Config update failed' };
    }
  }

  // Queue methods
  async getQueue(): Promise<QueueItem[]> {
    try {
      const response = await fetch(`${this.serverUrl}/queue`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      
      return await this.handleResponse(response) || [];
    } catch (error: any) {
      console.error('Get queue error:', error);
      return [];
    }
  }

  async addToQueue(track: Track, priority: 'normal' | 'high' | 'urgent' = 'normal') {
    try {
      const session = await this.getSession();
      const userId = session.user?.id || 'anonymous';
      
      const response = await fetch(`${this.serverUrl}/queue/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({ 
          track, 
          user_id: userId, 
          priority 
        })
      });
      
      const result = await this.handleResponse(response);
      this.emit('queue:updated', result.queue);
      return { success: true, queue: result.queue };
    } catch (error: any) {
      console.error('Add to queue error:', error);
      return { success: false, error: error.message || 'Failed to add to queue' };
    }
  }

  async removeFromQueue(itemId: string) {
    try {
      const response = await fetch(`${this.serverUrl}/queue/${itemId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      
      const result = await this.handleResponse(response);
      this.emit('queue:updated', result.queue);
      return { success: true, queue: result.queue };
    } catch (error: any) {
      console.error('Remove from queue error:', error);
      return { success: false, error: error.message || 'Failed to remove from queue' };
    }
  }

  async clearQueue() {
    try {
      const response = await fetch(`${this.serverUrl}/queue/clear`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      
      const result = await this.handleResponse(response);
      this.emit('queue:updated', []);
      return { success: true };
    } catch (error: any) {
      console.error('Clear queue error:', error);
      return { success: false, error: error.message || 'Failed to clear queue' };
    }
  }

  // Playlist methods
  async getPlaylists(): Promise<Playlist[]> {
    try {
      const response = await fetch(`${this.serverUrl}/playlists`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      
      return await this.handleResponse(response) || [];
    } catch (error: any) {
      console.error('Get playlists error:', error);
      return [];
    }
  }

  async createPlaylist(name: string, description?: string, isPublic: boolean = false) {
    try {
      const response = await fetch(`${this.serverUrl}/playlists`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.accessToken}`
        },
        body: JSON.stringify({
          name,
          description,
          is_public: isPublic
        })
      });
      
      const result = await this.handleResponse(response);
      return { success: true, playlist: result.playlist };
    } catch (error: any) {
      console.error('Create playlist error:', error);
      return { success: false, error: error.message || 'Failed to create playlist' };
    }
  }

  // Hardware control methods
  async getHardwareStatus(): Promise<HardwareStatus | null> {
    try {
      const response = await fetch(`${this.serverUrl}/hardware/status`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`
        }
      });
      
      return await this.handleResponse(response);
    } catch (error: any) {
      console.error('Get hardware status error:', error);
      return null;
    }
  }

  async sendHardwareCommand(command: string, data?: any) {
    try {
      const response = await fetch(`${this.serverUrl}/hardware/command`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({ command, data })
      });
      
      const result = await this.handleResponse(response);
      this.emit('hardware:status', result.status);
      return { success: true, status: result.status };
    } catch (error: any) {
      console.error('Hardware command error:', error);
      return { success: false, error: error.message || 'Hardware command failed' };
    }
  }

  // YouTube integration
  async searchYouTube(query: string, maxResults: number = 10): Promise<Track[]> {
    try {
      const response = await fetch(
        `${this.serverUrl}/youtube/search?q=${encodeURIComponent(query)}&maxResults=${maxResults}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`
          }
        }
      );
      
      const result = await this.handleResponse(response);
      return result?.tracks || [];
    } catch (error: any) {
      console.error('YouTube search error:', error);
      return [];
    }
  }

  // Event system for real-time updates
  on(event: string, callback: Function) {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  off(event: string, callback: Function) {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any) {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  // Register client session
  async registerSession(clientType: ClientType) {
    try {
      const session = await this.getSession();
      const response = await fetch(`${this.serverUrl}/session/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({
          client_type: clientType,
          user_id: session.user?.id
        })
      });
      
      const result = await this.handleResponse(response);
      return { success: true, session: result.session };
    } catch (error: any) {
      console.error('Register session error:', error);
      return { success: false, error: error.message || 'Session registration failed' };
    }
  }
}

// Create singleton instance
export const djamms = new DJAMMSClient();
