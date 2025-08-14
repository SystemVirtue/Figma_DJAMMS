import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { Clock, Music } from 'lucide-react';
import { getPriorityColor } from '../../utils/player-utils';
import type { QueueItem } from '../../types/djamms';

interface QueueSidebarProps {
  queue: QueueItem[];
}

export function QueueSidebar({ queue }: QueueSidebarProps) {
  return (
    <div className="w-96 border-l border-white/10 bg-black/20">
      <Card className="h-full rounded-none bg-transparent border-none text-white">
        <CardHeader className="border-b border-white/10">
          <CardTitle className="flex items-center gap-2 text-white">
            <Clock className="h-5 w-5" />
            Up Next
          </CardTitle>
          <CardDescription className="text-white/70">
            {queue.length} tracks in queue
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-12rem)]">
            {queue.length > 0 ? (
              <div className="p-4 space-y-3">
                {queue.map((item, index) => (
                  <div 
                    key={item.id}
                    className={`p-3 rounded-lg transition-colors ${
                      index === 0 ? 'bg-primary/20 border border-primary/30' : 'bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Badge 
                        variant={index === 0 ? 'default' : 'outline'}
                        className={`text-xs min-w-8 text-center ${
                          index === 0 ? 'bg-primary' : 'bg-white/10 text-white border-white/20'
                        }`}
                      >
                        {index === 0 ? '♪' : index + 1}
                      </Badge>
                      
                      {item.track.thumbnail ? (
                        <img 
                          src={item.track.thumbnail}
                          alt={item.track.title}
                          className="w-10 h-10 rounded object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded bg-white/10 flex items-center justify-center">
                          <Music className="h-5 w-5 text-white/50" />
                        </div>
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium truncate text-white">
                          {item.track.title}
                        </h4>
                        <p className="text-xs text-white/70 truncate">
                          {item.track.artist}
                        </p>
                      </div>
                      
                      <Badge 
                        variant="outline"
                        className={`text-xs ${getPriorityColor(item.priority)}`}
                      >
                        {item.priority}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center p-8">
                <Clock className="h-12 w-12 text-white/30 mb-4" />
                <h3 className="text-lg font-medium text-white mb-2">Queue Empty</h3>
                <p className="text-sm text-white/70">
                  No tracks queued for playback
                </p>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}