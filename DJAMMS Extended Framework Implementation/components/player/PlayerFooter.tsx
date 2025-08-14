import React from 'react';
import type { HardwareStatus } from '../../types/djamms';

interface PlayerFooterProps {
  hardwareStatus: HardwareStatus | null;
  queueLength: number;
}

export function PlayerFooter({ hardwareStatus, queueLength }: PlayerFooterProps) {
  return (
    <div className="p-4 border-t border-white/10 bg-black/20">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-6 text-white/70">
          <span>Status: {hardwareStatus?.player_state || 'Ready'}</span>
          <span>Queue: {queueLength} tracks</span>
          <span>
            Position: {(hardwareStatus?.queue_position || 0) + 1} of {queueLength}
          </span>
        </div>
        
        <div className="text-white/50">
          {hardwareStatus?.last_updated && (
            <span>
              Updated: {new Date(hardwareStatus.last_updated).toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}