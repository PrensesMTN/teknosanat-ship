import React from 'react';
import {
  Rocket,
  Crosshair,
  Camera,
  Image as ImageIcon,
  Sun,
  Moon,
  SlidersHorizontal,
  DoorOpen,
} from 'lucide-react';
import { BrandingConfig, ThemeMode } from '../types';
import { resolveAssetUrl } from '../services/assetResolver';

interface HUDOverlayProps {
  branding: BrandingConfig;
  assetBaseUrl?: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onResetCamera: () => void;
  onEnterWalkthrough?: () => void;
  onConceptView?: () => void;
  onOpenConceptModal?: () => void;
  onOpenDashboard?: () => void;
  isEmbed?: boolean;
  hasDraft?: boolean;
}

export const HUDOverlay: React.FC<HUDOverlayProps> = ({
  branding,
  assetBaseUrl,
  theme,
  onToggleTheme,
  onResetCamera,
  onEnterWalkthrough,
  onConceptView,
  onOpenConceptModal,
  onOpenDashboard,
  isEmbed = false,
  hasDraft = false,
}) => {
  const isLight = theme === 'light';
  const logoSrc = resolveAssetUrl(branding.logoUrl, assetBaseUrl);

  const secondaryBtnClass = isLight
    ? 'bg-slate-100 hover:bg-slate-200 border border-slate-200/90 text-slate-700'
    : 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200';

  const iconBtnClass = isLight
    ? 'bg-slate-100 hover:bg-slate-200 border border-slate-200/90 text-slate-600'
    : 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300';

  return (
    <header
      className={`relative z-20 flex flex-wrap justify-between items-center gap-3 px-4 sm:px-6 py-2.5 border-b backdrop-blur-xl transition-colors duration-200 ${
        isLight
          ? 'border-slate-200 bg-white/90 text-slate-900 shadow-xs'
          : 'border-white/10 bg-slate-950/85 text-slate-100'
      }`}
    >
      {/* Brand Lockup */}
      <div className="flex items-center gap-3">
        <div
          className={`flex items-center justify-center w-9 h-9 rounded-lg border overflow-hidden shrink-0 ${
            isLight
              ? 'border-slate-200 bg-slate-100 text-slate-700'
              : 'border-white/10 bg-slate-900 text-sky-400'
          }`}
        >
          {logoSrc ? (
            <img src={logoSrc} alt={branding.academyName} className="w-full h-full object-contain p-1" />
          ) : (
            <Rocket className="w-4.5 h-4.5" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1
              className={`font-orbitron font-semibold text-sm sm:text-base tracking-tight ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {branding.academyName || 'TeknoSanat Akademi'}
            </h1>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${
                isLight
                  ? 'bg-slate-100 text-slate-600 border border-slate-200'
                  : 'bg-white/[0.07] text-slate-300 border border-white/10'
              }`}
            >
              {branding.subtitle || '3D Sanal Kampüs'}
            </span>
            {hasDraft && (
              <span className="text-[10px] px-2 py-0.5 rounded-md font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
                Taslak Aktif
              </span>
            )}
          </div>
          <p className={`text-[11px] hidden sm:block ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            İnteraktif 3D Gövde &amp; İç Mekan Turu
          </p>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
        {onEnterWalkthrough && (
          <button
            id="enterWalkthroughBtn"
            type="button"
            onClick={onEnterWalkthrough}
            className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="Kıç giriş kapısından geminin içine gir ve odaları dolaş"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>Kapıdan İçeri Gir</span>
          </button>
        )}

        {!isEmbed && branding.showConceptButton && onOpenConceptModal && (
          <button
            id="openConceptModalBtn"
            type="button"
            onClick={onOpenConceptModal}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer ${secondaryBtnClass}`}
            title="Orijinal konsept çizimini incele"
          >
            <ImageIcon className="w-3.5 h-3.5 opacity-80" />
            <span className="hidden md:inline">Konsept</span>
          </button>
        )}

        {onConceptView && (
          <button
            id="conceptViewBtn"
            type="button"
            onClick={onConceptView}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer ${secondaryBtnClass}`}
            title="Yan profil açısına odaklan"
          >
            <Camera className="w-3.5 h-3.5 opacity-80" />
            <span className="hidden lg:inline">Profil</span>
          </button>
        )}

        <button
          id="resetCameraBtn"
          type="button"
          onClick={onResetCamera}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer ${secondaryBtnClass}`}
          title="Kamerayı sıfırla"
        >
          <Crosshair className="w-3.5 h-3.5 opacity-80" />
          <span className="hidden sm:inline">Odaklan</span>
        </button>

        <div className={`w-px h-5 mx-0.5 ${isLight ? 'bg-slate-200' : 'bg-white/10'}`} />

        <button
          id="toggleThemeBtn"
          type="button"
          onClick={onToggleTheme}
          className={`p-1.5 rounded-lg transition cursor-pointer ${iconBtnClass}`}
          title={isLight ? 'Karanlık temaya geç' : 'Aydınlık temaya geç'}
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        {!isEmbed && branding.showDashboardLink && onOpenDashboard && (
          <button
            id="openDashboardBtn"
            type="button"
            onClick={onOpenDashboard}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer ${
              isLight
                ? 'bg-slate-900 hover:bg-slate-800 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-100'
            }`}
            title="Yönetim Paneli (Dashboard)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Yönetim</span>
          </button>
        )}
      </div>
    </header>
  );
};
