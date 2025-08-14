import { useState, useEffect } from 'react';
import { djamms } from '../utils/djamms-client';
import { POLL_INTERVAL, PROGRESS_UPDATE_INTERVAL, DEFAULT_TRACK_DURATION } from '../constants/player-constants';
import type { HardwareStatus, QueueItem } from '../types/djamms';

export function usePlayerState(hardwareStatus: HardwareStatus | null) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Load queue data
  useEffect(() => {
    loadQueue();
    
    const interval = setInterval(loadQueue, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  // Simulate playback progress
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (hardwareStatus?.player_state === 'playing' && hardwareStatus.current_track) {
      interval = setInterval(() => {
        setCurrentTime(prev => {
          const duration = hardwareStatus.current_track?.duration || DEFAULT_TRACK_DURATION;
          return prev >= duration ? 0 : prev + 1;
        });
      }, PROGRESS_UPDATE_INTERVAL);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [hardwareStatus?.player_state, hardwareStatus?.current_track]);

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

  const handleHardwareCommand = async (command: string, data?: any) => {
    setIsLoading(true);
    
    try {
      await djamms.sendHardwareCommand(command, data);
    } catch (err) {
      console.error(`Hardware command '${command}' failed:`, err);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    queue,
    currentTime,
    isLoading,
    handleHardwareCommand
  };
}