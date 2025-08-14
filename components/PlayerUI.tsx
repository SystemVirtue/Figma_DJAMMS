import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Radio, Disc3, Headphones, Clock } from 'lucide-react';
import { djamms } from '../utils/djamms-client';
import { CurrentTrackDisplay } from './player/CurrentTrackDisplay';
import { QueueSidebar } from './player/QueueSidebar';
import { PlayerHeader } from './player/PlayerHeader';
import { PlayerFooter } from './player/PlayerFooter';
import { usePlayerState } from '../hooks/usePlayerState';
import { PLAYER_STYLES } from '../constants/player-constants';
import type { HardwareStatus, QueueItem } from '../types/djamms';

interface PlayerUIProps {
  hardwareStatus: HardwareStatus | null;
}

export function PlayerUI({ hardwareStatus }: PlayerUIProps) {
  const {
    queue,
    currentTime,
    isLoading,
    handleHardwareCommand
  } = usePlayerState(hardwareStatus);

  const currentTrack = hardwareStatus?.current_track || queue[0]?.track;

  return (
    <div className={PLAYER_STYLES.container}>
      <PlayerHeader hardwareStatus={hardwareStatus} />
      
      <div className="flex-1 flex">
        <div className="flex-1 flex flex-col">
          <CurrentTrackDisplay
            currentTrack={currentTrack}
            hardwareStatus={hardwareStatus}
            currentTime={currentTime}
            isLoading={isLoading}
            onHardwareCommand={handleHardwareCommand}
          />
        </div>
        
        <QueueSidebar queue={queue} />
      </div>

      <PlayerFooter
        hardwareStatus={hardwareStatus}
        queueLength={queue.length}
      />
    </div>
  );
}