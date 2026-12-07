import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Mouse, Move, ZoomIn, Loader2, Compass } from 'lucide-react';
import { Engine, EngineViewMode, WalkthroughState } from './core/Engine';
import { HUDOverlay } from './components/HUDOverlay';
import { Navigation } from './components/Navigation';
import { InfoCard } from './components/InfoCard';
import { RoomHotspots } from './components/RoomHotspots';
import { ConceptModal } from './components/ConceptModal';
import { WalkthroughHUD } from './components/WalkthroughHUD';
import { ScanViewerOverlay } from './components/ScanViewerOverlay';
import { Dashboard } from './dashboard/Dashboard';
import { DEFAULT_SITE_CONFIG } from './config/defaultConfig';
import { loadSiteConfig } from './services/configService';
import { resolveAssetUrl } from './services/assetResolver';
import { ScanLoadStatus } from './scene/InteriorManager';
import { HotspotCoordinate, SiteConfig, ThemeMode } from './types';

type AppRoute = 'viewer' | 'dashboard';

function parseRouteFromHash(): AppRoute {
  if (typeof window === 'undefined') return 'viewer';
  return window.location.hash.toLowerCase().startsWith('#/dashboard') ? 'dashboard' : 'viewer';
}

function parseQueryOptions(): { isEmbed: boolean; themeOverride: ThemeMode | null } {
  if (typeof window === 'undefined') return { isEmbed: false, themeOverride: null };
  const params = new URLSearchParams(window.location.search);
  const isEmbed = params.get('embed') === '1' || params.get('embed') === 'true';
  const rawTheme = params.get('theme');
  const themeOverride: ThemeMode | null =
    rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : null;
  return { isEmbed, themeOverride };
}

export default function App() {
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);

  const [{ isEmbed, themeOverride }] = useState(() => parseQueryOptions());
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [serverConfig, setServerConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [hasDraft, setHasDraft] = useState<boolean>(false);
  const [isConfigLoading, setIsConfigLoading] = useState<boolean>(true);

  const [selectedRoomKey, setSelectedRoomKey] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(
    () =>
      themeOverride ||
      (localStorage.getItem('mothership_theme') as ThemeMode) ||
      DEFAULT_SITE_CONFIG.branding.defaultTheme
  );
  const [viewMode, setViewMode] = useState<EngineViewMode>('exterior');
  const [walkState, setWalkState] = useState<WalkthroughState>({
    x: 3.4,
    z: -3.2,
    yaw: Math.PI,
    currentZoneKey: 'kic_corridor',
    currentZoneLabel: 'KIÇ GİRİŞ KORİDORU',
    isRoom: false,
  });
  const [scanStatus, setScanStatus] = useState<ScanLoadStatus>({
    state: 'idle',
    mode: 'procedural',
    progress: 0,
  });
  const [pendingScanRoom, setPendingScanRoom] = useState<string | null>(null);

  const [hotspots, setHotspots] = useState<HotspotCoordinate[]>([]);
  const [isConceptModalOpen, setIsConceptModalOpen] = useState<boolean>(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState<boolean>(false);
  const [conceptOverlayEnabled, setConceptOverlayEnabled] = useState<boolean>(
    DEFAULT_SITE_CONFIG.exterior.enableConceptOverlay
  );

  // Hash navigation listener
  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseRouteFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Load runtime config on startup
  useEffect(() => {
    let cancelled = false;
    loadSiteConfig()
      .then((loaded) => {
        if (cancelled) return;
        setSiteConfig(loaded.config);
        setServerConfig(loaded.serverConfig);
        setHasDraft(loaded.source === 'draft');
        setConceptOverlayEnabled(loaded.config.exterior.enableConceptOverlay);
        if (!themeOverride && !localStorage.getItem('mothership_theme')) {
          setTheme(loaded.config.branding.defaultTheme || 'dark');
        }
      })
      .finally(() => {
        if (!cancelled) setIsConfigLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [themeOverride]);

  // Keep document title synchronized
  useEffect(() => {
    if (siteConfig.branding.siteTitle) {
      document.title = siteConfig.branding.siteTitle;
    }
  }, [siteConfig.branding.siteTitle]);

  const navigateTo = useCallback((target: AppRoute) => {
    window.location.hash = target === 'dashboard' ? '#/dashboard' : '#/';
    setRoute(target);
  }, []);

  // Room selection handler
  const handleSelectRoom = useCallback((key: string) => {
    setSelectedRoomKey(key);
    setIsMobileNavOpen(false);
    if (engineRef.current) {
      engineRef.current.selectRoom(key);
    }
  }, []);

  // Enter Walkthrough through Kıç Entrance Door
  const handleEnterWalkthrough = useCallback(() => {
    setSelectedRoomKey(null);
    setIsMobileNavOpen(false);
    setViewMode('walkthrough');
    if (engineRef.current) {
      engineRef.current.enterWalkthroughFromDoor();
    }
  }, []);

  const exteriorSignature = [
    siteConfig.hosting.assetBaseUrl,
    siteConfig.exterior.hullGlbUrl,
    siteConfig.exterior.conceptImageUrl,
    siteConfig.exterior.scale,
  ].join('|');

  // Initialize Three.js Engine when in viewer route and config is ready
  useEffect(() => {
    if (isConfigLoading || route !== 'viewer' || !canvasContainerRef.current) return;

    const engine = new Engine(canvasContainerRef.current, siteConfig, {
      onRoomSelect: (key: string) => {
        handleSelectRoom(key);
      },
      onHotspotsUpdate: (coords: HotspotCoordinate[]) => {
        setHotspots(coords);
      },
      onWalkthroughStateChange: (nextWalk) => {
        setWalkState(nextWalk);
      },
      onScanStatusChange: (nextStatus) => {
        setScanStatus(nextStatus);
      },
    });

    engine.setTheme(theme);
    engineRef.current = engine;

    if (pendingScanRoom && siteConfig.rooms[pendingScanRoom]) {
      setSelectedRoomKey(pendingScanRoom);
      setViewMode('scan');
      engine.enterRoomInterior(pendingScanRoom);
      setPendingScanRoom(null);
    } else {
      setViewMode('exterior');
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // Re-init Three.js scene only when route/loading/exterior model URLs change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConfigLoading, route, exteriorSignature, handleSelectRoom, handleEnterWalkthrough]);

  // Propagate live room/branding edits to an active Engine instance
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.updateConfig(siteConfig);
      setConceptOverlayEnabled(siteConfig.exterior.enableConceptOverlay);
    }
  }, [siteConfig]);

  // Sync theme changes with Three.js Engine
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setTheme(theme);
    }
  }, [theme]);

  // Toggle Concept Overlay
  const handleToggleConceptOverlay = () => {
    if (engineRef.current) {
      const next = engineRef.current.toggleConceptOverlay();
      setConceptOverlayEnabled(next);
    } else {
      setConceptOverlayEnabled((prev) => !prev);
    }
  };

  // Toggle Dark / Light Theme
  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('mothership_theme', next);
      return next;
    });
  };

  // Close Info Card
  const handleCloseInfo = () => {
    setSelectedRoomKey(null);
    if (engineRef.current) {
      engineRef.current.selectRoom(null);
    }
  };

  // Open Room Scan (from InfoCard or WalkthroughHUD)
  const handleOpenRoomScan = (roomKey?: string) => {
    const targetKey = roomKey || selectedRoomKey;
    if (!targetKey || !siteConfig.rooms[targetKey]) return;
    setSelectedRoomKey(targetKey);
    setViewMode('scan');
    setScanStatus({
      state: 'idle',
      mode: siteConfig.rooms[targetKey].scan?.mode || 'procedural',
      progress: 0,
    });
    if (engineRef.current) {
      engineRef.current.enterRoomInterior(targetKey);
    }
  };

  // Exit Room Scan (back to Walkthrough or Exterior)
  const handleExitScan = (returnToWalkthrough: boolean) => {
    if (returnToWalkthrough) {
      setViewMode('walkthrough');
      if (engineRef.current) {
        engineRef.current.exitRoomInterior(true);
      }
    } else {
      setViewMode('exterior');
      if (engineRef.current) {
        engineRef.current.exitRoomInterior(false);
      }
    }
  };

  const handleExitWalkthrough = () => {
    setViewMode('exterior');
    if (engineRef.current) {
      engineRef.current.exitWalkthrough();
    }
  };

  // Reset Camera View
  const handleResetCamera = () => {
    if (engineRef.current) {
      engineRef.current.resetCameraView();
    }
  };

  // Concept View Camera
  const handleConceptView = () => {
    if (engineRef.current) {
      engineRef.current.setConceptProfileView();
    }
  };

  if (isConfigLoading) {
    return (
      <div className="h-[100dvh] w-full bg-[#090d16] text-slate-200 flex flex-col items-center justify-center gap-3 font-mono text-xs">
        <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
        <span>KAMPÜS YAPILANDIRMASI YÜKLENİYOR...</span>
      </div>
    );
  }

  if (route === 'dashboard' && !isEmbed) {
    return (
      <Dashboard
        config={siteConfig}
        serverConfig={serverConfig}
        hasDraft={hasDraft}
        onConfigChange={(next, draftFlag) => {
          setSiteConfig(next);
          setHasDraft(draftFlag);
          if (selectedRoomKey && !next.rooms[selectedRoomKey]) {
            setSelectedRoomKey(null);
          }
        }}
        onBackToViewer={() => navigateTo('viewer')}
        onPreviewScan={(roomKey) => {
          setPendingScanRoom(roomKey);
          navigateTo('viewer');
        }}
      />
    );
  }

  const selectedRoom = selectedRoomKey ? siteConfig.rooms[selectedRoomKey] : null;
  const isLight = theme === 'light';
  const resolvedConceptUrl = resolveAssetUrl(
    siteConfig.exterior.conceptImageUrl,
    siteConfig.hosting.assetBaseUrl
  );

  const visibleRoomsCount = Object.values(siteConfig.rooms).filter((r) => r.visible !== false).length;

  return (
    <div
      className={`bg-sci-fi-grid h-[100dvh] w-full flex flex-col overflow-hidden select-none transition-colors duration-300 ${
        isLight ? 'light-theme bg-slate-50 text-slate-900' : 'bg-[#090d16] text-slate-100'
      }`}
    >
      {/* Top HUD Header */}
      {viewMode === 'exterior' && (
        <HUDOverlay
          branding={siteConfig.branding}
          assetBaseUrl={siteConfig.hosting.assetBaseUrl}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onResetCamera={handleResetCamera}
          onEnterWalkthrough={handleEnterWalkthrough}
          onConceptView={handleConceptView}
          onOpenConceptModal={() => setIsConceptModalOpen(true)}
          onOpenDashboard={() => navigateTo('dashboard')}
          isEmbed={isEmbed}
          hasDraft={hasDraft && !isEmbed}
        />
      )}

      {/* Main 3D Viewport Container */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Three.js Canvas Target */}
        <div
          ref={canvasContainerRef}
          id="canvas-container"
          className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing touch-none"
        />

        {/* Dynamic Floating Labels Container (Exterior Mode) */}
        {viewMode === 'exterior' && (
          <RoomHotspots
            rooms={siteConfig.rooms}
            hotspots={hotspots}
            theme={theme}
            selectedRoomKey={selectedRoomKey}
            onSelectRoom={handleSelectRoom}
            hideOnMobile={Boolean(selectedRoom) || isMobileNavOpen}
          />
        )}

        {/* Desktop Left Sector List (Exterior Mode) */}
        {viewMode === 'exterior' && (
          <div className="hidden md:flex absolute top-6 left-6 z-20 flex-col gap-3 pointer-events-auto">
            <Navigation
              rooms={siteConfig.rooms}
              theme={theme}
              selectedRoomKey={selectedRoomKey}
              onSelectRoom={handleSelectRoom}
              conceptOverlayEnabled={conceptOverlayEnabled}
              onToggleConceptOverlay={handleToggleConceptOverlay}
            />
          </div>
        )}

        {/* Mobile Floating Rooms Trigger & Bottom Drawer (Exterior Mode) */}
        {viewMode === 'exterior' && !isMobileNavOpen && !selectedRoom && (
          <button
            id="mobileRoomsBtn"
            type="button"
            onClick={() => setIsMobileNavOpen(true)}
            className={`md:hidden absolute bottom-[max(0.875rem,env(safe-area-inset-bottom))] left-3 z-20 px-3.5 py-2 rounded-full hud-panel text-xs font-semibold flex items-center gap-2 cursor-pointer pointer-events-auto ${
              isLight ? 'text-slate-800' : 'text-slate-100'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            <span>Bölümler ({visibleRoomsCount})</span>
          </button>
        )}

        {viewMode === 'exterior' && isMobileNavOpen && (
          <div className="md:hidden">
            <div
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] z-30 pointer-events-auto"
              onClick={() => setIsMobileNavOpen(false)}
            />
            <div className="absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 pointer-events-auto">
              <Navigation
                className="w-full"
                rooms={siteConfig.rooms}
                theme={theme}
                selectedRoomKey={selectedRoomKey}
                onSelectRoom={handleSelectRoom}
                conceptOverlayEnabled={conceptOverlayEnabled}
                onToggleConceptOverlay={handleToggleConceptOverlay}
                onCloseMobile={() => setIsMobileNavOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Right HUD Panel / Mobile Bottom Sheet - Room Details (Exterior Mode) */}
        {selectedRoom && viewMode === 'exterior' && (
          <div className="absolute inset-x-2.5 bottom-[max(0.625rem,env(safe-area-inset-bottom))] md:inset-x-auto md:top-6 md:right-6 md:bottom-6 z-30 pointer-events-auto flex items-end md:items-start">
            <InfoCard
              room={selectedRoom}
              assetBaseUrl={siteConfig.hosting.assetBaseUrl}
              theme={theme}
              onClose={handleCloseInfo}
              onEnterInterior={() => handleOpenRoomScan(selectedRoom.id)}
            />
          </div>
        )}

        {/* Walkthrough First-Person HUD + Interactive Mini-Map */}
        {viewMode === 'walkthrough' && (
          <WalkthroughHUD
            config={siteConfig}
            walkState={walkState}
            theme={theme}
            onWalkInput={(dir, active) => engineRef.current?.setWalkInput(dir, active)}
            onTeleportRoom={(roomKey) => engineRef.current?.teleportWalkthroughToRoom(roomKey)}
            onOpenRoomScan={(roomKey) => handleOpenRoomScan(roomKey)}
            onExitWalkthrough={handleExitWalkthrough}
          />
        )}

        {/* Multi-Format Interior Scan Overlay */}
        {viewMode === 'scan' && selectedRoom && (
          <ScanViewerOverlay
            room={selectedRoom}
            status={scanStatus}
            onReturnToWalkthrough={() => handleExitScan(true)}
            onExitToExterior={() => handleExitScan(false)}
          />
        )}

        {/* Footer HUD Controls Help (Exterior Mode, Desktop only) */}
        {viewMode === 'exterior' && (
          <div
            className={`absolute bottom-3 left-4 sm:left-6 z-20 text-[11px] items-center gap-3 sm:gap-4 px-3 py-1.5 rounded-lg border backdrop-blur-md pointer-events-none transition-colors ${
              selectedRoom ? 'hidden xl:flex' : 'hidden md:flex'
            } ${
              isLight
                ? 'bg-white/90 text-slate-600 border-slate-200 shadow-xs'
                : 'bg-slate-900/80 text-slate-300 border-white/10'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <Mouse className="w-3.5 h-3.5 text-sky-400" />
              <span>Sol Tık: Döndür</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              <Move className="w-3.5 h-3.5 text-sky-400" />
              <span>Sağ Tık: Kaydır</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ZoomIn className="w-3.5 h-3.5 text-sky-400" />
              <span>Tekerlek: Yakınlaştır</span>
            </div>
          </div>
        )}

        {/* Concept Comparison Modal */}
        <ConceptModal
          isOpen={isConceptModalOpen}
          conceptImageUrl={resolvedConceptUrl}
          theme={theme}
          onClose={() => setIsConceptModalOpen(false)}
          onAlignCamera={handleConceptView}
        />
      </div>
    </div>
  );
}
