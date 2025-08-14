// Core DJAMMS Types and Interfaces

export type ClientType = 'AdminBrowser' | 'UserConsole' | 'Kiosk' | 'PlayerUI';

export type Priority = 'urgent' | 'vip' | 'high' | 'paid' | 'normal' | 'low';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'kiosk' | 'vip';
  created_at: string;
  metadata?: Record<string, any>;
  preferences?: UserPreferences;
}

export interface UserPreferences {
  auto_queue: boolean;
  preferred_volume: number;
  favorite_genres: string[];
  notification_settings: {
    track_start: boolean;
    queue_updates: boolean;
    system_alerts: boolean;
  };
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  duration: number;
  youtube_id?: string;
  spotify_id?: string;
  local_path?: string;
  thumbnail?: string;
  added_by: string;
  added_at: string;
  play_count: number;
  last_played?: string;
  metadata?: Record<string, any>;
  popularity_score?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  owner_id: string;
  tracks: Track[];
  is_public: boolean;
  is_collaborative: boolean;
  created_at: string;
  updated_at: string;
  play_count: number;
  total_duration: number;
  metadata?: Record<string, any>;
  tags?: string[];
}

export interface QueueItem {
  id: string;
  track: Track;
  user_id: string;
  position: number;
  added_at: string;
  priority: Priority;
  estimated_play_time?: string;
  request_type?: 'manual' | 'playlist' | 'auto' | 'admin';
  votes?: number;
  comments?: string;
}

export interface Session {
  id: string;
  client_type: ClientType;
  user_id?: string;
  connected_at: string;
  last_activity: string;
  ip_address?: string;
  user_agent?: string;
  metadata?: Record<string, any>;
}

export interface HardwareStatus {
  player_state: 'playing' | 'paused' | 'stopped' | 'loading' | 'buffering';
  volume: number;
  current_track?: Track;
  queue_position: number;
  hardware_connected: boolean;
  last_updated: string;
  playback_position?: number;
  repeat_mode?: 'off' | 'one' | 'all';
  shuffle_enabled?: boolean;
  crossfade_enabled?: boolean;
  equalizer_settings?: Record<string, number>;
}

export interface SystemConfig {
  youtube_api_key?: string;
  spotify_client_id?: string;
  spotify_client_secret?: string;
  hardware_enabled: boolean;
  cloud_sync_enabled: boolean;
  max_queue_size: number;
  auto_play: boolean;
  volume_default: number;
  crossfade_duration: number;
  queue_fair_play: boolean;
  priority_weights: Record<Priority, number>;
  voting_enabled: boolean;
  comments_enabled: boolean;
  analytics_enabled: boolean;
  initialized?: boolean;
  initialized_at?: string;
}

export interface QueueAnalytics {
  total_requests: number;
  average_wait_time: number;
  peak_queue_size: number;
  popular_tracks: Track[];
  popular_artists: { name: string; play_count: number }[];
  user_activity: { user_id: string; request_count: number }[];
  priority_distribution: Record<Priority, number>;
  hourly_activity: number[];
  genre_distribution: Record<string, number>;
}

export interface SystemAnalytics {
  uptime: number;
  total_tracks_played: number;
  total_users: number;
  active_sessions: number;
  queue_health: 'healthy' | 'busy' | 'overloaded';
  hardware_uptime: number;
  error_rate: number;
  performance_metrics: {
    avg_response_time: number;
    queue_processing_time: number;
    track_load_time: number;
  };
}

// WebSocket Event Types
export interface WebSocketEvents {
  // Client management
  'client:register': { type: ClientType; user_id?: string };
  'client:disconnect': { session_id: string };
  'client:heartbeat': { session_id: string; timestamp: string };
  
  // Queue management
  'queue:add': { track: Track; user_id: string; priority?: Priority; request_type?: string };
  'queue:remove': { item_id: string; reason?: string };
  'queue:reorder': { items: QueueItem[] };
  'queue:clear': { reason?: string };
  'queue:updated': { queue: QueueItem[]; analytics?: QueueAnalytics };
  'queue:vote': { item_id: string; user_id: string; vote: 'up' | 'down' };
  
  // Playlist management
  'playlist:create': Playlist;
  'playlist:update': Playlist;
  'playlist:delete': { playlist_id: string };
  'playlist:updated': { playlists: Playlist[] };
  'playlist:import': { playlist_data: any };
  'playlist:export': { playlist_id: string };
  
  // Player control
  'player:play': { track?: Track };
  'player:pause': {};
  'player:stop': {};
  'player:skip': {};
  'player:previous': {};
  'player:seek': { position: number };
  'player:volume': { level: number };
  'player:repeat': { mode: 'off' | 'one' | 'all' };
  'player:shuffle': { enabled: boolean };
  'player:crossfade': { enabled: boolean; duration?: number };
  'player:status': HardwareStatus;
  
  // Hardware control
  'hardware:command': { command: string; data?: any };
  'hardware:status': HardwareStatus;
  'hardware:connect': {};
  'hardware:disconnect': {};
  
  // Cloud synchronization
  'sync:request': { type: 'playlists' | 'tracks' | 'users' | 'analytics' | 'full' };
  'sync:status': { syncing: boolean; progress?: number; error?: string };
  'sync:complete': { type: string; timestamp: string };
  
  // Analytics and monitoring
  'analytics:queue': QueueAnalytics;
  'analytics:system': SystemAnalytics;
  'analytics:user': { user_id: string; stats: any };
  
  // System events
  'system:config': SystemConfig;
  'system:error': { message: string; code?: string; level: 'info' | 'warning' | 'error' | 'critical' };
  'system:notification': { type: 'info' | 'warning' | 'error'; message: string; user_id?: string };
  'system:maintenance': { mode: boolean; message?: string };
  
  // User interactions
  'user:join': { user: User; session: Session };
  'user:leave': { user_id: string; session_id: string };
  'user:activity': { user_id: string; action: string; data?: any };
  
  // Chat and social features (optional)
  'chat:message': { user_id: string; message: string; timestamp: string };
  'chat:reaction': { message_id: string; user_id: string; reaction: string };
}

// Permission Matrix
export interface PermissionMatrix {
  AdminBrowser: string[];
  UserConsole: string[];
  Kiosk: string[];
  PlayerUI: string[];
}

export const DEFAULT_PERMISSIONS: PermissionMatrix = {
  AdminBrowser: [
    'full_control', 'hardware_access', 'cloud_sync', 'user_management',
    'playlist_admin', 'queue_control', 'system_config', 'analytics_access',
    'priority_override', 'emergency_controls', 'maintenance_mode'
  ],
  UserConsole: [
    'playlist_view', 'playlist_create', 'track_request', 'queue_view',
    'basic_controls', 'profile_edit', 'voting', 'comments', 'social_features'
  ],
  Kiosk: [
    'playlist_interact', 'track_select', 'limited_controls', 'queue_add',
    'basic_voting', 'simple_interface'
  ],
  PlayerUI: [
    'display_only', 'status_view', 'basic_playback_info'
  ]
};

export const PRIORITY_WEIGHTS: Record<Priority, number> = {
  urgent: 1000,
  vip: 800,
  high: 600,
  paid: 400,
  normal: 200,
  low: 100
};

export const QUEUE_FAIR_PLAY_RULES = {
  max_consecutive_tracks_per_user: 3,
  min_time_between_user_requests: 300, // 5 minutes in seconds
  vip_bypass_fair_play: true,
  admin_bypass_fair_play: true
};