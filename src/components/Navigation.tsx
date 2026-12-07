import React from 'react';
import {
  Compass,
  Rocket,
  ChevronRight,
  Sparkles,
  Coffee,
  Bath,
  Zap,
  PlayCircle,
  Package,
  Eye,
  GraduationCap,
  Layers,
  Crown,
  X,
} from 'lucide-react';
import { RoomData, ThemeMode } from '../types';
import { formatHexColor } from '../utils/color';

interface NavigationProps {
  rooms: Record<string, RoomData>;
  theme?: ThemeMode;
  selectedRoomKey: string | null;
  onSelectRoom: (key: string) => void;
  conceptOverlayEnabled?: boolean;
  onToggleConceptOverlay?: () => void;
  className?: string;
  onCloseMobile?: () => void;
}

const BADGE_ICONS: Record<string, React.ReactNode> = {
  'shuttle-space': <Rocket className="w-3.5 h-3.5" />,
  'diagram-project': <Sparkles className="w-3.5 h-3.5" />,
  'mug-hot': <Coffee className="w-3.5 h-3.5" />,
  restroom: <Bath className="w-3.5 h-3.5" />,
  bolt: <Zap className="w-3.5 h-3.5" />,
  'circle-play': <PlayCircle className="w-3.5 h-3.5" />,
  'boxes-stacked': <Package className="w-3.5 h-3.5" />,
  crown: <Crown className="w-3.5 h-3.5" />,
  eye: <Eye className="w-3.5 h-3.5" />,
  'graduation-cap': <GraduationCap className="w-3.5 h-3.5" />,
};

export const Navigation: React.FC<NavigationProps> = ({
  rooms,
  theme = 'dark',
  selectedRoomKey,
  onSelectRoom,
  conceptOverlayEnabled = false,
  onToggleConceptOverlay,
  className = 'w-60',
  onCloseMobile,
}) => {
  const isLight = theme === 'light';

  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      {/* Room Navigation List */}
      <div className="hud-panel p-2.5 rounded-xl flex flex-col gap-1.5 max-h-[60dvh] md:max-h-[65vh] overflow-y-auto">
        <div
          className={`flex items-center justify-between text-[11px] font-medium px-1.5 pb-1 border-b ${
            isLight ? 'text-slate-500 border-slate-200' : 'text-slate-400 border-white/10'
          }`}
        >
          <span>Kampüs Bölümleri ({Object.values(rooms).filter((r) => r.visible !== false).length})</span>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Menüyü Kapat"
              className={`p-1 rounded-md transition cursor-pointer ${
                isLight ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-white/10 text-slate-300'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div id="quickNavList" className="flex flex-col gap-0.5 text-xs">
          {Object.keys(rooms).map((key) => {
            const room = rooms[key];
            if (!room || room.visible === false) return null;
            const isSelected = selectedRoomKey === key;
            const dotColor = formatHexColor(room.color);

            return (
              <button
                id={`quick-nav-${key}`}
                key={key}
                type="button"
                onClick={() => onSelectRoom(key)}
                className={`text-left px-2.5 py-1.5 rounded-lg transition flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? isLight
                      ? 'bg-sky-50 text-sky-900 font-semibold'
                      : 'bg-white/[0.12] text-white font-semibold'
                    : isLight
                      ? 'hover:bg-slate-100 text-slate-700'
                      : 'hover:bg-white/[0.06] text-slate-300'
                }`}
              >
                <span className="truncate flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                  <span className="opacity-75 shrink-0">
                    {BADGE_ICONS[room.badgeIcon] || <Compass className="w-3.5 h-3.5" />}
                  </span>
                  <span className="truncate">{room.title}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-45" />
              </button>
            );
          })}
        </div>
      </div>

      {onToggleConceptOverlay && (
        <button
          id="btnToggleConceptOverlay"
          type="button"
          onClick={onToggleConceptOverlay}
          className={`hud-panel w-full px-3 py-2 rounded-xl text-[11px] font-medium transition flex items-center justify-between cursor-pointer ${
            conceptOverlayEnabled
              ? isLight
                ? 'text-sky-800 border-sky-200'
                : 'text-sky-200 border-sky-500/30'
              : isLight
                ? 'text-slate-500'
                : 'text-slate-400'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <Layers className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <span className="truncate">2D Çizim Katmanı</span>
          </span>
          <span className="text-[10px] opacity-80">{conceptOverlayEnabled ? 'Açık' : 'Kapalı'}</span>
        </button>
      )}
    </div>
  );
};
