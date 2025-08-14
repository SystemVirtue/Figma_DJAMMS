import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Create Supabase client for server operations
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-4d0696b7/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Initialize system configuration
app.post("/make-server-4d0696b7/init", async (c) => {
  try {
    const defaultConfig = {
      hardware_enabled: false,
      cloud_sync_enabled: true,
      max_queue_size: 50,
      auto_play: true,
      volume_default: 0.7,
      initialized: true,
      initialized_at: new Date().toISOString()
    };
    
    await kv.set('system:config', defaultConfig);
    await kv.set('system:queue', []);
    await kv.set('system:playlists', []);
    await kv.set('system:hardware_status', {
      player_state: 'stopped',
      volume: 0.7,
      queue_position: 0,
      hardware_connected: false,
      last_updated: new Date().toISOString()
    });
    
    console.log('DJAMMS system initialized successfully');
    return c.json({ success: true, config: defaultConfig });
  } catch (error) {
    console.log(`System initialization error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

// Get system configuration
app.get("/make-server-4d0696b7/config", async (c) => {
  try {
    const config = await kv.get('system:config') || {};
    return c.json(config);
  } catch (error) {
    console.log(`Config retrieval error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

// Update system configuration
app.post("/make-server-4d0696b7/config", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !user) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const updates = await c.req.json();
    const currentConfig = await kv.get('system:config') || {};
    const newConfig = { ...currentConfig, ...updates, updated_at: new Date().toISOString() };
    
    await kv.set('system:config', newConfig);
    
    return c.json({ success: true, config: newConfig });
  } catch (error) {
    console.log(`Config update error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

// Queue management endpoints
app.get("/make-server-4d0696b7/queue", async (c) => {
  try {
    const queue = await kv.get('system:queue') || [];
    return c.json(queue);
  } catch (error) {
    console.log(`Queue retrieval error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

app.post("/make-server-4d0696b7/queue/add", async (c) => {
  try {
    const { track, user_id, priority = 'normal' } = await c.req.json();
    const queue = await kv.get('system:queue') || [];
    const config = await kv.get('system:config') || {};
    
    if (queue.length >= (config.max_queue_size || 50)) {
      return c.json({ error: 'Queue is full' }, 400);
    }

    const queueItem = {
      id: crypto.randomUUID(),
      track,
      user_id,
      position: queue.length,
      added_at: new Date().toISOString(),
      priority
    };

    // Sort by priority: urgent -> high -> normal
    const priorityOrder = { urgent: 0, high: 1, normal: 2 };
    queue.push(queueItem);
    queue.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    
    // Update positions
    queue.forEach((item, index) => {
      item.position = index;
    });

    await kv.set('system:queue', queue);
    
    return c.json({ success: true, queue });
  } catch (error) {
    console.log(`Queue add error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

app.delete("/make-server-4d0696b7/queue/:id", async (c) => {
  try {
    const itemId = c.req.param('id');
    const queue = await kv.get('system:queue') || [];
    
    const updatedQueue = queue.filter(item => item.id !== itemId);
    // Update positions
    updatedQueue.forEach((item, index) => {
      item.position = index;
    });
    
    await kv.set('system:queue', updatedQueue);
    
    return c.json({ success: true, queue: updatedQueue });
  } catch (error) {
    console.log(`Queue remove error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

app.post("/make-server-4d0696b7/queue/clear", async (c) => {
  try {
    await kv.set('system:queue', []);
    return c.json({ success: true, queue: [] });
  } catch (error) {
    console.log(`Queue clear error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

// Playlist management endpoints
app.get("/make-server-4d0696b7/playlists", async (c) => {
  try {
    const playlists = await kv.get('system:playlists') || [];
    return c.json(playlists);
  } catch (error) {
    console.log(`Playlists retrieval error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

app.post("/make-server-4d0696b7/playlists", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !user) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const { name, description, tracks = [], is_public = false } = await c.req.json();
    
    const playlist = {
      id: crypto.randomUUID(),
      name,
      description,
      owner_id: user.id,
      tracks,
      is_public,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const playlists = await kv.get('system:playlists') || [];
    playlists.push(playlist);
    await kv.set('system:playlists', playlists);
    
    return c.json({ success: true, playlist });
  } catch (error) {
    console.log(`Playlist creation error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

// Hardware status endpoints
app.get("/make-server-4d0696b7/hardware/status", async (c) => {
  try {
    const status = await kv.get('system:hardware_status') || {
      player_state: 'stopped',
      volume: 0.7,
      queue_position: 0,
      hardware_connected: false,
      last_updated: new Date().toISOString()
    };
    return c.json(status);
  } catch (error) {
    console.log(`Hardware status error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

app.post("/make-server-4d0696b7/hardware/command", async (c) => {
  try {
    const { command, data } = await c.req.json();
    const currentStatus = await kv.get('system:hardware_status') || {};
    
    // Simulate hardware command processing
    let newStatus = { ...currentStatus, last_updated: new Date().toISOString() };
    
    switch (command) {
      case 'play':
        newStatus.player_state = 'playing';
        if (data?.track) {
          newStatus.current_track = data.track;
        }
        break;
      case 'pause':
        newStatus.player_state = 'paused';
        break;
      case 'stop':
        newStatus.player_state = 'stopped';
        break;
      case 'volume':
        newStatus.volume = data?.level || newStatus.volume;
        break;
      case 'skip':
        newStatus.queue_position = Math.max(0, newStatus.queue_position + 1);
        break;
      default:
        return c.json({ error: 'Unknown command' }, 400);
    }
    
    await kv.set('system:hardware_status', newStatus);
    
    return c.json({ success: true, status: newStatus });
  } catch (error) {
    console.log(`Hardware command error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

// User signup endpoint
app.post("/make-server-4d0696b7/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password || !name) {
      return c.json({ error: 'Email, password, and name are required' }, 400);
    }

    if (password.length < 6) {
      return c.json({ error: 'Password must be at least 6 characters' }, 400);
    }

    // Check if this is the first user (should be admin)
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const isFirstUser = !existingUsers.users || existingUsers.users.length === 0;

    // Determine role: first user becomes admin, or admin if email contains 'admin'
    const role = isFirstUser || email.toLowerCase().includes('admin') ? 'admin' : 'user';

    // Create user in Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: {
        name,
        role
      },
      email_confirm: true // Auto-confirm email for development
    });

    if (error) {
      console.log(`Signup error: ${error.message}`);
      return c.json({ error: error.message }, 400);
    }

    if (!data.user) {
      return c.json({ error: 'Failed to create user' }, 500);
    }

    // Create our custom user object
    const user = {
      id: data.user.id,
      email: data.user.email!,
      name: data.user.user_metadata.name,
      role: data.user.user_metadata.role || 'user',
      created_at: data.user.created_at || new Date().toISOString(),
      metadata: data.user.user_metadata,
      preferences: {
        auto_queue: false,
        preferred_volume: 0.7,
        favorite_genres: [],
        notification_settings: {
          track_start: true,
          queue_updates: true,
          system_alerts: false
        }
      }
    };

    console.log(`User created successfully: ${user.email} with role: ${user.role}`);
    return c.json({ success: true, user });

  } catch (error) {
    console.log(`Signup error: ${error}`);
    return c.json({ error: error.message || 'Signup failed' }, 500);
  }
});

// Demo admin creation endpoint (for development)
app.post("/make-server-4d0696b7/create-demo-admin", async (c) => {
  try {
    const demoEmail = 'admin@djamms.local';
    const demoPassword = 'admin123';
    const demoName = 'DJAMMS Admin';

    // Check if demo admin already exists
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const adminExists = existingUsers.users?.some(user => user.email === demoEmail);

    if (adminExists) {
      return c.json({ error: 'Demo admin already exists', email: demoEmail }, 400);
    }

    // Create demo admin user
    const { data, error } = await supabase.auth.admin.createUser({
      email: demoEmail,
      password: demoPassword,
      user_metadata: {
        name: demoName,
        role: 'admin'
      },
      email_confirm: true
    });

    if (error) {
      console.log(`Demo admin creation error: ${error.message}`);
      return c.json({ error: error.message }, 400);
    }

    if (!data.user) {
      return c.json({ error: 'Failed to create demo admin' }, 500);
    }

    console.log(`Demo admin created: ${demoEmail}`);
    return c.json({
      success: true,
      message: 'Demo admin created successfully',
      credentials: { email: demoEmail, password: demoPassword }
    });

  } catch (error) {
    console.log(`Demo admin creation error: ${error}`);
    return c.json({ error: error.message || 'Demo admin creation failed' }, 500);
  }
});

// User session management
app.post("/make-server-4d0696b7/session/register", async (c) => {
  try {
    const { client_type, user_id } = await c.req.json();
    
    const session = {
      id: crypto.randomUUID(),
      client_type,
      user_id,
      connected_at: new Date().toISOString(),
      last_activity: new Date().toISOString()
    };

    const sessions = await kv.get('system:sessions') || [];
    sessions.push(session);
    await kv.set('system:sessions', sessions);
    
    return c.json({ success: true, session });
  } catch (error) {
    console.log(`Session registration error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

// YouTube integration endpoint
app.get("/make-server-4d0696b7/youtube/search", async (c) => {
  try {
    const query = c.req.query('q');
    const maxResults = c.req.query('maxResults') || '10';
    
    if (!query) {
      return c.json({ error: 'Query parameter required' }, 400);
    }

    const config = await kv.get('system:config') || {};
    const apiKey = config.youtube_api_key;
    
    if (!apiKey) {
      return c.json({ error: 'YouTube API key not configured' }, 400);
    }

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&q=${encodeURIComponent(query)}&maxResults=${maxResults}&key=${apiKey}`
    );
    
    if (!response.ok) {
      return c.json({ error: 'YouTube API request failed' }, 500);
    }
    
    const data = await response.json();
    
    const tracks = data.items.map(item => ({
      id: item.id.videoId,
      title: item.snippet.title,
      artist: item.snippet.channelTitle,
      youtube_id: item.id.videoId,
      thumbnail: item.snippet.thumbnails.default.url,
      duration: 0, // Would need additional API call to get duration
      added_by: 'search',
      added_at: new Date().toISOString(),
      play_count: 0
    }));
    
    return c.json({ tracks });
  } catch (error) {
    console.log(`YouTube search error: ${error}`);
    return c.json({ error: error.message }, 500);
  }
});

Deno.serve(app.fetch);
