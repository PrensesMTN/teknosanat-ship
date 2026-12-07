import React from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  MapPin,
  Glasses,
  DoorOpen,
  Compass,
} from 'lucide-react';
import { SiteConfig, ThemeMode } from '../types';
import { WalkthroughState } from '../core/Engine';
import { formatHexColor } from '../utils/color';

interface WalkthroughHUDProps {
  config: SiteConfig;
  walkState: WalkthroughState;
  theme?: ThemeMode;
  onWalkInput: (dir: 'forward' | 'backward' | 'left' | 'right', active: boolean) => void;
  onTeleportRoom: (roomKey: string) => void;
  onOpenRoomScan: (roomKey: string) => void;
  onExitWalkthrough: () => void;
}

export const WalkthroughHUD: React.FC<WalkthroughHUDProps> = ({
  config,
  walkState,
  theme = 'dark',
  onWalkInput,
  onTeleportRoom,
  onOpenRoomScan,
  onExitWalkthrough,
}) => {
  const isLight = theme === 'light';
  const activeRoom =
    walkState.isRoom && walkState.currentZoneKey ? config.rooms[walkState.currentZoneKey] : null;

  // Compact flush SVG mini-map bounds matching version 4 layout (X: [-8.6, 8.4], Z: [-5.4, 5.4])
  const minBx = -8.6;
  const maxBx = 8.4;
  const minBz = -5.4;
  const maxBz = 5.4;
  const svgW = 248;
  const svgH = 158;

  const toSvgX = (bx: number) => ((bx - minBx) / (maxBx - minBx)) * svgW;
  const toSvgY = (bz: number) => ((bz - minBz) / (maxBz - minBz)) * svgH;
  const scaleW = (bw: number) => (bw / (maxBx - minBx)) * svgW;
  const scaleH = (bd: number) => (bd / (maxBz - minBz)) * svgH;

  const dirX = -Math.sin(walkState.yaw);
  const dirZ = -Math.cos(walkState.yaw);
  const playerSvgX = toSvgX(walkState.x);
  const playerSvgY = toSvgY(walkState.z);
  const lookAngleDeg = (Math.atan2(dirZ, dirX) * 180) / Math.PI;

  const holdProps = (dir: 'forward' | 'backward' | 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onWalkInput(dir, true);
    },
    onPointerUp: () => onWalkInput(dir, false),
    onPointerLeave: () => onWalkInput(dir, false),
    onPointerCancel: () => onWalkInput(dir, false),
  });

  const dpadBtnClass =
    'h-7 rounded-md bg-white/[0.08] hover:bg-white/[0.16] border border-white/10 flex items-center justify-center text-slate-200 cursor-pointer active:scale-95 transition';

  return (
    <div className="absolute inset-0 pointer-events-none z-30">
      {/* Top Location Pill & Room Scan Trigger */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 px-3 w-full max-w-2xl pointer-events-auto">
        <div
          className={`px-4 py-2 rounded-full border backdrop-blur-xl flex items-center gap-2.5 shadow-lg ${
            isLight
              ? 'bg-white/92 border-slate-200 text-slate-800'
              : 'bg-slate-900/90 border-white/15 text-slate-100'
          }`}
        >
          <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="text-xs">
            <span className="font-orbitron font-semibold">
              {walkState.currentZoneLabel || 'Gemi İç Güverte'}
            </span>
            {activeRoom && activeRoom.doors && activeRoom.doors.length > 0 && (
              <span className="hidden sm:inline text-slate-400 ml-2">
                · Kapılar: {activeRoom.doors.join(', ')}
              </span>
            )}
          </div>
        </div>

        {activeRoom && (
          <button
            type="button"
            onClick={() => onOpenRoomScan(activeRoom.id)}
            className="px-4 py-2 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs shadow-md flex items-center gap-1.5 cursor-pointer transition"
          >
            <Glasses className="w-3.5 h-3.5" />
            <span>Bu Odanın Taramasını Aç</span>
          </button>
        )}
      </div>

      {/* Bottom-Left Controls: D-Pad + Help + Exit */}
      <div className="absolute bottom-5 left-4 sm:left-6 flex flex-col gap-2.5 pointer-events-auto">
        <div className="hud-panel p-3 rounded-xl flex items-center gap-3.5">
          <div className="grid grid-cols-3 gap-1 w-24 shrink-0">
            <div />
            <button type="button" {...holdProps('forward')} aria-label="İleri Yürü" className={dpadBtnClass}>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <div />
            <button type="button" {...holdProps('left')} aria-label="Sola Adım" className={dpadBtnClass}>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button type="button" {...holdProps('backward')} aria-label="Geri Yürü" className={dpadBtnClass}>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button type="button" {...holdProps('right')} aria-label="Sağa Adım" className={dpadBtnClass}>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-[11px] space-y-0.5 leading-snug">
            <div className="font-semibold text-slate-100 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-sky-400" />
              <span>İç Mekan Gezintisi</span>
            </div>
            <div className="text-slate-400">W/A/S/D veya Oklar: Yürü</div>
            <div className="text-slate-400">Sürükle: Etrafa Bak · Tıkla: Git</div>
          </div>
        </div>

        <button
          id="exitWalkthroughBtn"
          type="button"
          onClick={onExitWalkthrough}
          className="px-4 py-2 rounded-xl hud-panel-amber hover:bg-slate-800/95 text-slate-100 font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-slate-300" />
          <span>Dış Görünüme Dön</span>
        </button>
      </div>

      {/* Bottom-Right Interactive Mini-Map */}
      <div className="hidden sm:flex flex-col gap-2 absolute bottom-5 right-5 p-3 rounded-xl hud-panel pointer-events-auto">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-300 border-b border-white/10 pb-1.5">
          <span>Kat Planı (Odaya Tıkla)</span>
          <button
            type="button"
            onClick={() => onTeleportRoom('entrance')}
            className="px-2 py-0.5 rounded-md bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-slate-200 flex items-center gap-1 cursor-pointer text-[10px]"
            title="Kıç Giriş Kapısına Dön"
          >
            <DoorOpen className="w-3 h-3 text-sky-400" />
            <span>Giriş</span>
          </button>
        </div>

        <svg
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="rounded-lg bg-slate-950/90 border border-white/10"
        >
          {/* Corridors */}
          <rect
            x={toSvgX(2.6)}
            y={toSvgY(-4.4)}
            width={scaleW(1.6)}
            height={scaleH(5.2)}
            fill="rgba(56,189,248,0.12)"
            stroke="rgba(148,163,184,0.3)"
            strokeWidth={0.8}
          />
          <rect
            x={toSvgX(-5.0)}
            y={toSvgY(-0.8)}
            width={scaleW(9.2)}
            height={scaleH(1.6)}
            fill="rgba(56,189,248,0.12)"
            stroke="rgba(148,163,184,0.3)"
            strokeWidth={0.8}
          />

          {/* Rooms (clickable to teleport) */}
          {Object.entries(config.rooms).map(([key, room]) => {
            if (room.visible === false) return null;
            const rx = toSvgX(room.pos.x - room.size.x / 2);
            const ry = toSvgY(room.pos.z - room.size.z / 2);
            const rw = scaleW(room.size.x);
            const rh = scaleH(room.size.z);
            const isHere = walkState.currentZoneKey === key;
            const clr = formatHexColor(room.color);
            return (
              <g key={key} onClick={() => onTeleportRoom(key)} className="cursor-pointer">
                <rect
                  x={rx}
                  y={ry}
                  width={rw}
                  height={rh}
                  rx={2}
                  fill={isHere ? 'rgba(14,165,233,0.35)' : 'rgba(30,41,59,0.75)'}
                  stroke={isHere ? '#38bdf8' : clr}
                  strokeWidth={isHere ? 1.5 : 0.8}
                />
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 + 2}
                  textAnchor="middle"
                  fill={isHere ? '#ffffff' : '#cbd5e1'}
                  fontSize="6.5"
                  fontFamily="Inter, sans-serif"
                  fontWeight={isHere ? '700' : '500'}
                >
                  {room.title.split(' ')[0].slice(0, 9)}
                </text>
              </g>
            );
          })}

          {/* Kıç Entrance Portal Marker */}
          <rect x={toSvgX(2.7)} y={toSvgY(-4.5)} width={scaleW(1.4)} height={3} fill="#38bdf8" />

          {/* Live Player Position & View Cone */}
          <g transform={`translate(${playerSvgX}, ${playerSvgY}) rotate(${lookAngleDeg})`}>
            <polygon points="0,0 14,-7 14,7" fill="rgba(56,189,248,0.32)" />
            <circle cx={0} cy={0} r={3.8} fill="#38bdf8" stroke="#ffffff" strokeWidth={1.2} />
          </g>
        </svg>
      </div>
    </div>
  );
};
