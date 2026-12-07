import React, { useState } from 'react';
import {
  Palette,
  LayoutGrid,
  Server,
  Code2,
  Shield,
  ArrowLeft,
  Save,
  LogOut,
  Rocket,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { SessionSecrets, SiteConfig, StorageProviderType } from '../types';
import { saveLocalDraftConfig } from '../services/configService';
import {
  clearSessionSecrets,
  getSessionSecrets,
  publishConfig,
  PublishResult,
  setSessionSecrets,
} from '../services/storageAdapters';
import { DashboardAuth } from './DashboardAuth';
import { BrandingTab } from './tabs/BrandingTab';
import { RoomsTab } from './tabs/RoomsTab';
import { HostingTab } from './tabs/HostingTab';
import { EmbedTab } from './tabs/EmbedTab';
import { SecurityTab } from './tabs/SecurityTab';

type DashboardTabId = 'branding' | 'rooms' | 'hosting' | 'embed' | 'security';

const AUTH_SESSION_KEY = 'teknosanat_admin_auth_v1';

interface DashboardProps {
  config: SiteConfig;
  serverConfig: SiteConfig;
  hasDraft: boolean;
  onConfigChange: (next: SiteConfig, isDraft: boolean) => void;
  onBackToViewer: () => void;
  onPreviewScan?: (roomKey: string) => void;
}

const PROVIDER_LABELS: Record<StorageProviderType, string> = {
  static: 'Statik JSON',
  github: 'GitHub Sync',
  custom_api: 'Özel API',
};

const TABS: { id: DashboardTabId; label: string; icon: React.ReactNode }[] = [
  { id: 'branding', label: 'Genel & 3D Model', icon: <Palette className="w-4 h-4" /> },
  { id: 'rooms', label: 'Sektörler & Taramalar', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'hosting', label: 'Sunucu & Hosting', icon: <Server className="w-4 h-4" /> },
  { id: 'embed', label: 'Domain & Embed', icon: <Code2 className="w-4 h-4" /> },
  { id: 'security', label: 'Güvenlik & Yedek', icon: <Shield className="w-4 h-4" /> },
];

export const Dashboard: React.FC<DashboardProps> = ({
  config,
  serverConfig,
  hasDraft,
  onConfigChange,
  onBackToViewer,
  onPreviewScan,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => sessionStorage.getItem(AUTH_SESSION_KEY) === '1'
  );
  const [activeTab, setActiveTab] = useState<DashboardTabId>('rooms');
  const [secrets, setSecretsState] = useState<SessionSecrets>(() => getSessionSecrets());
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<PublishResult | null>(null);

  const handleAuthenticated = () => {
    sessionStorage.setItem(AUTH_SESSION_KEY, '1');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    clearSessionSecrets();
    setSecretsState({ githubToken: '', apiToken: '' });
    setIsAuthenticated(false);
  };

  const handleSecretsChange = (nextSecrets: SessionSecrets) => {
    setSecretsState(nextSecrets);
    setSessionSecrets(nextSecrets);
  };

  const handleEditConfig = (next: SiteConfig) => {
    saveLocalDraftConfig(next);
    onConfigChange(next, true);
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setPublishResult(null);
    const res = await publishConfig(config, secrets);
    setPublishResult(res);
    if (res.ok && res.provider !== 'static') {
      onConfigChange(config, false);
    }
    setIsPublishing(false);
  };

  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const authoritativeHash =
    (import.meta.env.VITE_ADMIN_PASSWORD_HASH as string | undefined)?.trim() ||
    serverConfig.security.adminPasswordHash ||
    (isLocalhost ? config.security.adminPasswordHash : '');

  const canAccessDashboard = isAuthenticated && (Boolean(authoritativeHash) || isLocalhost);

  if (!canAccessDashboard) {
    return (
      <DashboardAuth
        expectedPasswordHash={authoritativeHash}
        academyName={config.branding.academyName}
        onAuthenticated={handleAuthenticated}
        onFirstTimeSetup={(newSaltedHash) => {
          handleEditConfig({
            ...config,
            security: {
              ...config.security,
              adminPasswordHash: newSaltedHash,
            },
          });
        }}
        onBackToViewer={onBackToViewer}
      />
    );
  }

  return (
    <div className="h-[100dvh] w-full bg-slate-950 text-slate-100 flex flex-col overflow-hidden select-text">
      {/* Top Bar */}
      <header className="shrink-0 border-b border-slate-800 bg-slate-900/95 backdrop-blur-md px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
            <Rocket className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-orbitron font-bold text-sm sm:text-base text-cyan-300 tracking-wide">
                TEKNOSANAT YÖNETİM PANELİ
              </h1>
              <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300">
                {PROVIDER_LABELS[config.hosting.storageProvider]}
              </span>
              {hasDraft && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-mono text-amber-300">
                  TASLAK DEĞİŞİKLİKLER
                </span>
              )}
            </div>
            <p className="text-[11px] font-mono text-slate-400">
              {config.branding.academyName} • {Object.keys(config.rooms).length} Sektör
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToViewer}
            className="px-3 py-2 rounded-lg border border-slate-700 hover:border-cyan-500/60 bg-slate-900 text-xs font-mono text-slate-200 hover:text-cyan-300 flex items-center gap-1.5 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>3D Görünüme Dön</span>
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-60 text-white text-xs font-orbitron font-bold tracking-wider flex items-center gap-2 transition cursor-pointer shadow-[0_0_16px_rgba(6,182,212,0.3)]"
          >
            {isPublishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isPublishing ? 'YAYINLANIYOR...' : 'KAYDET / YAYINLA'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-lg border border-slate-800 hover:border-red-500/50 text-slate-400 hover:text-red-300 transition cursor-pointer"
            title="Oturumu Kapat"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Sidebar Navigation */}
        <aside className="shrink-0 md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/50 p-3 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-2.5 whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 border border-cyan-400/60 text-cyan-200 shadow-sm'
                    : 'border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Scrollable Content Pane */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {publishResult && (
            <div
              className={`p-4 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                publishResult.ok
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-100'
                  : 'bg-red-950/60 border-red-500/40 text-red-100'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {publishResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold">{publishResult.message}</div>
                  {publishResult.details && (
                    <div className="text-slate-300 mt-1">{publishResult.details}</div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPublishResult(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {activeTab === 'branding' && <BrandingTab config={config} onChange={handleEditConfig} />}
          {activeTab === 'rooms' && (
            <RoomsTab config={config} onChange={handleEditConfig} onPreviewScan={onPreviewScan} />
          )}
          {activeTab === 'hosting' && (
            <HostingTab
              config={config}
              secrets={secrets}
              onChange={handleEditConfig}
              onSecretsChange={handleSecretsChange}
            />
          )}
          {activeTab === 'embed' && <EmbedTab config={config} onChange={handleEditConfig} />}
          {activeTab === 'security' && (
            <SecurityTab
              config={config}
              serverConfig={serverConfig}
              hasDraft={hasDraft}
              onChange={handleEditConfig}
              onDiscardDraft={() => onConfigChange(serverConfig, false)}
            />
          )}
        </main>
      </div>
    </div>
  );
};
