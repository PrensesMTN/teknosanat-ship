import React from 'react';
import {
  Rocket,
  Sparkles,
  Coffee,
  Bath,
  Zap,
  PlayCircle,
  Package,
  Eye,
  GraduationCap,
  DoorOpen,
  Crown,
} from 'lucide-react';
import { HotspotCoordinate, RoomData, ThemeMode } from '../types';
import { formatHexColor } from '../utils/color';

interface RoomHotspotsProps {
  rooms: Record<string, RoomData>;
  hotspots: HotspotCoordinate[];
  theme?: ThemeMode;
  selectedRoomKey: string | null;
  onSelectRoom: (key: string) => void;
  hideOnMobile?: boolean;
}

const BADGE_ICONS: Record<string, React.ReactNode> = {
  'shuttle-space': <Rocket className="w-3 h-3" />,
  'diagram-project': <Sparkles className="w-3 h-3" />,
  'mug-hot': <Coffee className="w-3 h-3" />,
  restroom: <Bath className="w-3 h-3" />,
  bolt: <Zap className="w-3 h-3" />,
  'circle-play': <PlayCircle className="w-3 h-3" />,
  'boxes-stacked': <Package className="w-3 h-3" />,
  crown: <Crown className="w-3 h-3" />,
  eye: <Eye className="w-3 h-3" />,
  'graduation-cap': <GraduationCap className="w-3 h-3" />,
};

export const RoomHotspots: React.FC<RoomHotspotsProps> = ({
  rooms,
  hotspots,
  theme = 'dark',
  selectedRoomKey,
  onSelectRoom,
  hideOnMobile = false,
}) => {
  const isLight = theme === 'light';

  return (
    <div
      id="room-labels-container"
      className={`absolute inset-0 pointer-events-none z-20 ${hideOnMobile ? 'hidden md:block' : ''}`}
    >
      {hotspots.map((hs) => {
        if (!hs.visible) return null;
        const room = rooms[hs.key];
        if (!room || room.visible === false) return null;
        const isSelected = selectedRoomKey === hs.key;
        const accent = formatHexColor(room.color);

        return (
          <button
            id={`marker-${hs.key}`}
            key={hs.key}
            type="button"
            onClick={() => onSelectRoom(hs.key)}
            style={{
              left: `${hs.x}px`,
              top: `${hs.y}px`,
            }}
            className={`room-marker flex items-center gap-1 sm:gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border backdrop-blur-md text-[10px] sm:text-[11px] font-medium transition-all shadow-md ${
              isLight
                ? isSelected
                  ? 'bg-sky-600 border-sky-700 text-white scale-105 z-30'
                  : 'bg-white/90 border-slate-200 text-slate-800 hover:bg-white z-20'
                : isSelected
                  ? 'bg-sky-600 border-sky-400 text-white scale-105 z-30'
                  : 'bg-slate-900/85 border-white/15 text-slate-100 hover:bg-slate-800/95 z-20'
            }`}
          >
            <span
              className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : `${accent}26`,
                color: isSelected ? '#ffffff' : accent,
              }}
            >
              {BADGE_ICONS[room.badgeIcon] || <DoorOpen className="w-3 h-3" />}
            </span>
            <span>{room.title}</span>
          </button>
        );
      })}
    </div>
  );
};
