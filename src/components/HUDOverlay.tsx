import React, { useState } from 'react';
import {
  Rocket,
  Crosshair,
  Camera,
  Image as ImageIcon,
  Sun,
  Moon,
  SlidersHorizontal,
  DoorOpen,
  Menu,
  X,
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isLight = theme === 'light';
  const logoSrc = resolveAssetUrl(branding.logoUrl, assetBaseUrl);

  const secondaryBtnClass = isLight
    ? 'bg-slate-100 hover:bg-slate-200 border border-slate-200/90 text-slate-700'
    : 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200';

  const iconBtnClass = isLight
    ? 'bg-slate-100 hover:bg-slate-200 border border-slate-200/90 text-slate-600'
    : 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300';

  const mobileItemClass = `w-full px-3 py-2 rounded-lg text-xs font-medium transition flex items-center gap-2.5 text-left cursor-pointer ${
    isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-white/[0.08] text-slate-200'
  }`;

  return (
    <header
      className={`relative z-40 flex justify-between items-center gap-2 px-3 sm:px-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:py-2.5 border-b backdrop-blur-xl transition-colors duration-200 ${
        isLight
          ? 'border-slate-200 bg-white/90 text-slate-900 shadow-xs'
          : 'border-white/10 bg-slate-950/85 text-slate-100'
      }`}
    >
      {/* Brand Lockup */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <div
          className={`flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg border overflow-hidden shrink-0 ${
            isLight
              ? 'border-slate-200 bg-slate-100 text-slate-700'
              : 'border-white/10 bg-slate-900 text-sky-400'
          }`}
        >
          {logoSrc ? (
            <img src={logoSrc} alt={branding.academyName} className="w-full h-full object-contain p-1" />
          ) : (
            <Rocket className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1
              className={`font-orbitron font-semibold text-xs sm:text-base tracking-tight truncate ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {branding.academyName || 'TeknoSanat Akademi'}
            </h1>
            <span
              className={`hidden sm:inline-flex text-[11px] px-2 py-0.5 rounded-md font-medium shrink-0 ${
                isLight
                  ? 'bg-slate-100 text-slate-600 border border-slate-200'
                  : 'bg-white/[0.07] text-slate-300 border border-white/10'
              }`}
            >
              {branding.subtitle || '3D Sanal Kampüs'}
            </span>
            {hasDraft && (
              <span className="hidden sm:inline-flex text-[10px] px-2 py-0.5 rounded-md font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30 shrink-0">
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
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {onEnterWalkthrough && (
          <button
            id="enterWalkthroughBtn"
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              onEnterWalkthrough();
            }}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
            title="Kıç giriş kapısından geminin içine gir ve odaları dolaş"
          >
            <DoorOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">İçeri Gir</span>
            <span className="hidden sm:inline">Kapıdan İçeri Gir</span>
          </button>
        )}

        {/* Desktop Inline Actions */}
        <div className="hidden md:flex items-center gap-1.5 sm:gap-2">
          {!isEmbed && branding.showConceptButton && onOpenConceptModal && (
            <button
              id="openConceptModalBtn"
              type="button"
              onClick={onOpenConceptModal}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer ${secondaryBtnClass}`}
              title="Orijinal konsept çizimini incele"
            >
              <ImageIcon className="w-3.5 h-3.5 opacity-80" />
              <span>Konsept</span>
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
              <span>Profil</span>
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
            <span>Odaklan</span>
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

        {/* Mobile Compact Dropdown Menu */}
        <div className="md:hidden relative">
          <button
            id="mobileMenuBtn"
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className={`p-1.5 rounded-lg transition cursor-pointer ${iconBtnClass}`}
            aria-label="Menüyü Aç"
          >
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          {isMobileMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsMobileMenuOpen(false)}
              />
              <div
                className={`absolute right-0 top-full mt-2 w-48 rounded-xl p-1.5 z-50 shadow-2xl border backdrop-blur-xl ${
                  isLight
                    ? 'bg-white/95 border-slate-200 text-slate-800'
                    : 'bg-slate-900/95 border-white/15 text-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onResetCamera();
                    setIsMobileMenuOpen(false);
                  }}
                  className={mobileItemClass}
                >
                  <Crosshair className="w-3.5 h-3.5 text-sky-400" />
                  <span>Odaklan</span>
                </button>

                {onConceptView && (
                  <button
                    type="button"
                    onClick={() => {
                      onConceptView();
                      setIsMobileMenuOpen(false);
                    }}
                    className={mobileItemClass}
                  >
                    <Camera className="w-3.5 h-3.5 text-sky-400" />
                    <span>Yan Profil</span>
                  </button>
                )}

                {!isEmbed && branding.showConceptButton && onOpenConceptModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenConceptModal();
                      setIsMobileMenuOpen(false);
                    }}
                    className={mobileItemClass}
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                    <span>Konsept Görsel</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                    setIsMobileMenuOpen(false);
                  }}
                  className={mobileItemClass}
                >
                  {isLight ? (
                    <Moon className="w-3.5 h-3.5 text-sky-500" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>{isLight ? 'Karanlık Tema' : 'Aydınlık Tema'}</span>
                </button>

                {!isEmbed && branding.showDashboardLink && onOpenDashboard && (
                  <>
                    <div className={`my-1 border-t ${isLight ? 'border-slate-200' : 'border-white/10'}`} />
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        onOpenDashboard();
                      }}
                      className={mobileItemClass}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                      <span>Yönetim</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
