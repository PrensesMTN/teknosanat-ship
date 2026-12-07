import React from 'react';
import {
  X,
  DoorOpen,
  ChevronRight,
  Info,
  Cpu,
  Camera,
  Glasses,
  Rocket,
  Sparkles,
  Coffee,
  Bath,
  Zap,
  PlayCircle,
  Package,
  Eye,
  GraduationCap,
  Crown,
} from 'lucide-react';
import { InteriorScanMode, RoomData, ThemeMode } from '../types';
import { resolveAssetUrl } from '../services/assetResolver';

interface InfoCardProps {
  room: RoomData;
  assetBaseUrl?: string;
  theme?: ThemeMode;
  onClose: () => void;
  onEnterInterior: () => void;
  onSelectConnectedDoor?: (doorName: string) => void;
}

const SCAN_MODE_BADGE: Record<InteriorScanMode, string> = {
  procedural: '3D Simülasyon',
  glb: '3D Tarama (.GLB)',
  panorama360: '360° Panorama',
  embed: 'Sanal Tur',
};

const BADGE_ICONS: Record<string, React.ReactNode> = {
  'shuttle-space': <Rocket className="w-5 h-5" />,
  'diagram-project': <Sparkles className="w-5 h-5" />,
  'mug-hot': <Coffee className="w-5 h-5" />,
  restroom: <Bath className="w-5 h-5" />,
  bolt: <Zap className="w-5 h-5" />,
  'circle-play': <PlayCircle className="w-5 h-5" />,
  'boxes-stacked': <Package className="w-5 h-5" />,
  crown: <Crown className="w-5 h-5" />,
  eye: <Eye className="w-5 h-5" />,
  'graduation-cap': <GraduationCap className="w-5 h-5" />,
};

export const InfoCard: React.FC<InfoCardProps> = ({
  room,
  assetBaseUrl,
  theme = 'dark',
  onClose,
  onEnterInterior,
}) => {
  const isLight = theme === 'light';
  const scanMode: InteriorScanMode = room.scan?.mode || 'procedural';
  const resolvedImg = resolveAssetUrl(room.img, assetBaseUrl);

  return (
    <aside
      id="infoPanel"
      className="w-full md:w-96 max-h-[50dvh] md:max-h-[85dvh] hud-panel p-3.5 sm:p-5 rounded-2xl flex flex-col pointer-events-auto overflow-hidden"
    >
      {/* Header */}
      <div
        className={`flex items-start justify-between pb-2.5 sm:pb-3.5 border-b ${
          isLight ? 'border-slate-200' : 'border-white/10'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            id="infoBadge"
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-slate-100 border-slate-200 text-sky-600'
                : 'bg-slate-800/80 border-white/10 text-sky-400'
            }`}
          >
            {BADGE_ICONS[room.badgeIcon] || <DoorOpen className="w-5 h-5" />}
          </div>
          <div>
            <h2
              id="infoTitle"
              className={`font-orbitron font-semibold text-base tracking-tight ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {room.title}
            </h2>
            <span
              id="infoSubTitle"
              className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}
            >
              {room.subtitle}
            </span>
          </div>
        </div>
        <button
          id="closeInfoBtn"
          type="button"
          onClick={onClose}
          className={`p-1.5 rounded-lg transition cursor-pointer ${
            isLight
              ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              : 'text-slate-400 hover:text-white hover:bg-white/10'
          }`}
          aria-label="Kapat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto py-3 sm:py-4 space-y-3 sm:space-y-4 text-xs">
        {/* Telemetry Row */}
        <div
          className={`grid grid-cols-3 gap-2 p-3 rounded-xl border text-center ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-white/10'
          }`}
        >
          <div>
            <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Oksijen</div>
            <div className="text-emerald-500 font-semibold mt-0.5">%99.9</div>
          </div>
          <div className={`border-x ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Güç</div>
            <div className={`font-semibold mt-0.5 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>240 kW</div>
          </div>
          <div>
            <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Kapasite</div>
            <div id="infoCapacity" className="text-sky-500 font-semibold mt-0.5">
              {room.capacity}
            </div>
          </div>
        </div>

        {/* Description */}
        <div>
          <h3
            className={`font-semibold mb-1.5 flex items-center gap-1.5 ${
              isLight ? 'text-slate-800' : 'text-slate-200'
            }`}
          >
            <Info className="w-3.5 h-3.5 text-sky-400" />
            <span>Bölüm Tanımı</span>
          </h3>
          <p
            id="infoDescription"
            className={`leading-relaxed p-3 rounded-xl border ${
              isLight
                ? 'bg-slate-50 border-slate-200 text-slate-600'
                : 'bg-slate-950/50 border-white/10 text-slate-300'
            }`}
          >
            {room.desc}
          </p>
        </div>

        {/* Connected Doors */}
        <div>
          <h3
            className={`font-semibold mb-2 flex items-center gap-1.5 ${
              isLight ? 'text-slate-800' : 'text-slate-200'
            }`}
          >
            <DoorOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>Bağlantılı Kapı Geçişleri</span>
          </h3>
          <div id="infoDoors" className="flex flex-wrap gap-1.5 text-[11px]">
            {(room.doors && room.doors.length > 0 ? room.doors : ['Merkez Koridor']).map((door, idx) => (
              <span
                key={idx}
                className={`px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-slate-700'
                    : 'bg-white/[0.06] border-white/10 text-slate-200'
                }`}
              >
                <DoorOpen className="w-3 h-3 text-amber-400" />
                <span>{door}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Hardware Features */}
        <div>
          <h3
            className={`font-semibold mb-2 flex items-center gap-1.5 ${
              isLight ? 'text-slate-800' : 'text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-sky-400" />
            <span>Donanım ve Altyapı</span>
          </h3>
          <div id="infoFeatures" className="grid grid-cols-2 gap-1.5">
            {room.features.map((feat, idx) => (
              <div
                key={idx}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-700'
                    : 'bg-slate-950/50 border-white/10 text-slate-300'
                }`}
              >
                <ChevronRight className="w-3 h-3 shrink-0 text-sky-400" />
                <span className="truncate">{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sector Preview */}
        <div>
          <h3
            className={`font-semibold mb-1.5 flex items-center gap-1.5 ${
              isLight ? 'text-slate-800' : 'text-slate-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5 text-sky-400" />
            <span>Alan Önizlemesi</span>
          </h3>
          <div
            className={`relative w-full h-32 rounded-xl border overflow-hidden bg-slate-950 flex items-center justify-center group ${
              isLight ? 'border-slate-200' : 'border-white/10'
            }`}
          >
            <img
              id="infoImage"
              src={resolvedImg}
              alt={room.title}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm border border-white/15 text-[10px] font-medium text-slate-100">
              {SCAN_MODE_BADGE[scanMode]}
            </div>
          </div>
        </div>
      </div>

      {/* Primary CTA */}
      <div className={`pt-3.5 border-t ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
        <button
          id="btnEnterInterior"
          type="button"
          onClick={onEnterInterior}
          className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
        >
          <Glasses className="w-4 h-4" />
          <span>İç Mekan Taramasını Aç (3D / 360°)</span>
        </button>
      </div>
    </aside>
  );
};
