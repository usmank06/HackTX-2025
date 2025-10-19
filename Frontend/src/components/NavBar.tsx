import { Menu, Plus, Trash2, Target, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Avatar, AvatarFallback } from './ui/avatar';
import type { Map } from '../services/api';

interface NavBarProps {
  maps: Map[];
  currentMapId: string | null;
  onSelectMap: (mapId: string) => void;
  onNewMap: () => void;
  onDeleteMap: (mapId: string) => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
}

export function NavBar({ maps, currentMapId, onSelectMap, onNewMap, onDeleteMap, zoom, onZoomIn, onZoomOut, onRecenter }: NavBarProps) {
  const currentMap = maps.find((m) => m.mapId === currentMapId);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <nav className="fixed top-0 left-0 right-0 h-14 glass border-b border-border/50 z-50 flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2">
              <Menu className="w-4 h-4" />
              <span className="max-w-[200px] truncate">
                {currentMap?.title || 'Select a map'}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[320px] glass">
            <DropdownMenuItem onClick={onNewMap} className="gap-2">
              <Plus className="w-4 h-4" />
              <span>New Map</span>
            </DropdownMenuItem>
            {maps.length > 0 && <DropdownMenuSeparator />}
            {maps.length === 0 ? (
              <div className="px-4 py-6 text-center text-muted-foreground text-sm">
                No maps yet. Create one to get started!
              </div>
            ) : (
              maps.map((map) => (
                <div
                  key={map.mapId}
                  className="flex items-center group relative"
                >
                  <DropdownMenuItem
                    onClick={() => onSelectMap(map.mapId)}
                    className={`flex-1 pr-10 ${currentMapId === map.mapId ? 'bg-accent/10' : ''}`}
                  >
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="truncate">{map.title}</span>
                      <span className="text-xs text-muted-foreground">
                        Modified: {formatDate(map.lastModified)}
                      </span>
                    </div>
                  </DropdownMenuItem>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onDeleteMap(map.mapId);
                    }}
                    className="absolute right-2 h-8 w-8 flex items-center justify-center rounded-md opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Center controls */}
      <div className="flex items-center gap-2">
        <Button
          onClick={onZoomOut}
          size="icon"
          variant="ghost"
          className="h-8 w-8 hover:bg-accent/10 hover:text-accent"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </Button>
        
        <div className="px-3 py-1 glass rounded-full text-xs font-medium min-w-[70px] text-center">
          {Math.round(zoom * 100)}%
        </div>
        
        <Button
          onClick={onZoomIn}
          size="icon"
          variant="ghost"
          className="h-8 w-8 hover:bg-accent/10 hover:text-accent"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </Button>
        
        <div className="w-px h-6 bg-border/50 mx-1" />
        
        <Button
          onClick={onRecenter}
          size="sm"
          variant="ghost"
          className="gap-2 hover:bg-accent/10 hover:text-accent"
        >
          <Target className="w-4 h-4" />
          <span className="text-xs">Recenter</span>
        </Button>
      </div>

      <Avatar className="w-8 h-8 ring-2 ring-accent/20">
        <AvatarFallback className="bg-gradient-to-br from-accent to-accent/70 text-white">
          U
        </AvatarFallback>
      </Avatar>
    </nav>
  );
}
