import React from 'react';
import { Badge } from '../ui/badge';
import { Radio, Disc3, Headphones } from 'lucide-react';
import type { HardwareStatus } from '../../types/djamms';

interface PlayerHeaderProps {
  hardwareStatus: HardwareStatus | null;
}

export function PlayerHeader({ hardwareStatus }: PlayerHeaderProps) {
  return (
    <div className="p-6 border-b border-white/10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-full">
            <Disc3 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">DJAMMS Player</h1>
            <p className="text-white/70">Digital Jukebox System</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <Badge 
            variant={hardwareStatus?.hardware_connected ? 'default' : 'secondary'}
            className="bg-white/10 text-white border-white/20"
          >
            <Radio className="h-3 w-3 mr-1" />
            {hardwareStatus?.hardware_connected ? 'Live' : 'Offline'}
          </Badge>
          
          <Badge 
            variant="outline" 
            className="bg-white/10 text-white border-white/20"
          >
            <Headphones className="h-3 w-3 mr-1" />
            {Math.round((hardwareStatus?.volume || 0.7) * 100)}%
          </Badge>
        </div>
      </div>
    </div>
  );
}