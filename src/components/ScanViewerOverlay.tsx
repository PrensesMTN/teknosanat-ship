import React from 'react';
import {
  ArrowLeft,
  Footprints,
  Loader2,
  AlertTriangle,
  ExternalLink,
  Scan,
} from 'lucide-react';
import { InteriorScanMode, RoomData } from '../types';
import { ScanLoadStatus } from '../scene/InteriorManager';

interface ScanViewerOverlayProps {
  room: RoomData;
  status: ScanLoadStatus;
  onReturnToWalkthrough: () => void;
  onExitToExterior: () => void;
}

const MODE_LABELS: Record<InteriorScanMode, string> = {
  procedural: '3D Simülasyon',
  glb: '3D Tarama (.GLB / .GLTF)',
  panorama360: '360° Panorama',
  embed: 'Harici Sanal Tur',
};

export const ScanViewerOverlay: React.FC<ScanViewerOverlayProps> = ({
  room,
  status,
  onReturnToWalkthrough,
  onExitToExterior,
}) => {
  const scanMode: InteriorScanMode = room.scan?.mode || 'procedural';
  const embedUrl = room.scan?.embedUrl?.trim() || '';
  const isValidEmbed = scanMode === 'embed' && /^https?:\/\//i.test(embedUrl);

  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between">
      {/* Fullscreen Iframe when Embed mode is active */}
      {isValidEmbed && (
        <div className="absolute inset-0 bg-slate-950 pointer-events-auto z-0">
          <iframe
            src={embedUrl}
            title={`${room.title} - Sanal Tur`}
            className="w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"
            referrerPolicy="no-referrer"
            allow="fullscreen; xr-spatial-tracking; accelerometer; gyroscope"
            loading="eager"
          />
        </div>
      )}

      {/* Top Info Banner */}
      <div className="relative z-10 pt-[max(0.75rem,env(safe-area-inset-top))] px-3 sm:px-4 pb-2 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="px-4 py-2 rounded-xl hud-panel flex items-center gap-3 pointer-events-auto">
          <Scan className="w-4 h-4 text-sky-400 shrink-0" />
          <div>
            <div className="font-orbitron font-semibold text-sm text-white">{room.title}</div>
            <div className="text-[11px] text-slate-400">{MODE_LABELS[scanMode]}</div>
          </div>
        </div>

        {isValidEmbed && (
          <a
            href={embedUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-lg hud-panel text-xs font-medium text-slate-200 hover:text-white flex items-center gap-1.5 pointer-events-auto"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Yeni Sekmede Aç</span>
          </a>
        )}
      </div>

      {/* Center Loading / Error Indicator */}
      <div className="relative z-10 flex flex-col items-center justify-center px-4 pointer-events-none">
        {status.state === 'loading' && (
          <div className="px-5 py-3.5 rounded-xl hud-panel text-xs text-slate-200 flex flex-col items-center gap-2">
            <div className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
              <span>{status.message || 'İç mekan taraması yükleniyor...'}</span>
            </div>
            <div className="w-48 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-sky-500 transition-all duration-200"
                style={{ width: `${Math.max(8, status.progress)}%` }}
              />
            </div>
          </div>
        )}

        {status.state === 'error' && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-950/90 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2 max-w-lg shadow-lg">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{status.message}</span>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="relative z-10 pb-[max(1rem,env(safe-area-inset-bottom))] px-3 sm:px-4 pt-2 flex flex-wrap items-center justify-center gap-2.5 pointer-events-auto">
        <button
          type="button"
          onClick={onReturnToWalkthrough}
          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs shadow-sm flex items-center gap-2 cursor-pointer transition"
        >
          <Footprints className="w-4 h-4" />
          <span>İçeride Yürümeye Dön</span>
        </button>

        <button
          id="exitInteriorBtn"
          type="button"
          onClick={onExitToExterior}
          className="px-4 py-2 rounded-xl hud-panel-amber hover:bg-slate-800/95 text-slate-100 font-semibold text-xs transition flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-slate-300" />
          <span>Dış Görünüme Dön</span>
        </button>
      </div>
    </div>
  );
};
