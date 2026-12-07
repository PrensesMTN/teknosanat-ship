import React, { useState } from 'react';
import {
  Server,
  Cloud,
  Github,
  Webhook,
  HardDriveDownload,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  KeyRound,
} from 'lucide-react';
import { SessionSecrets, SiteConfig, StorageProviderType } from '../../types';
import { resolveAssetUrl } from '../../services/assetResolver';
import { downloadSiteConfigJson } from '../../services/configService';
import {
  ConnectionTestResult,
  testAssetUrl,
  testCustomApiConnection,
  testGitHubConnection,
} from '../../services/storageAdapters';

interface HostingTabProps {
  config: SiteConfig;
  secrets: SessionSecrets;
  onChange: (next: SiteConfig) => void;
  onSecretsChange: (next: SessionSecrets) => void;
}

const PROVIDERS: {
  id: StorageProviderType;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'static',
    title: 'Taşınabilir Statik Mod',
    subtitle: 'cPanel, Apache, Nginx, Cloudflare Pages, Netlify — sıfır backend gerektirir.',
    icon: <HardDriveDownload className="w-4 h-4 text-cyan-400" />,
  },
  {
    id: 'github',
    title: 'GitHub Repo Sync',
    subtitle: 'Değişiklikler doğrudan GitHub reposuna commit edilir, CI/CD otomatik yayınlar.',
    icon: <Github className="w-4 h-4 text-indigo-400" />,
  },
  {
    id: 'custom_api',
    title: 'Özel API / Sunucu',
    subtitle: 'Kendi Node / PHP / Cloudflare Worker endpoint adresinize PUT/POST ile kaydeder.',
    icon: <Webhook className="w-4 h-4 text-emerald-400" />,
  },
];

export const HostingTab: React.FC<HostingTabProps> = ({
  config,
  secrets,
  onChange,
  onSecretsChange,
}) => {
  const [testingCdn, setTestingCdn] = useState(false);
  const [cdnResult, setCdnResult] = useState<ConnectionTestResult | null>(null);

  const [testingProvider, setTestingProvider] = useState(false);
  const [providerResult, setProviderResult] = useState<ConnectionTestResult | null>(null);

  const updateHosting = <K extends keyof SiteConfig['hosting']>(
    field: K,
    value: SiteConfig['hosting'][K]
  ) => {
    onChange({
      ...config,
      hosting: {
        ...config.hosting,
        [field]: value,
      },
    });
  };

  const sampleResolvedGlb = resolveAssetUrl(config.exterior.hullGlbUrl, config.hosting.assetBaseUrl);

  const handleTestCdn = async () => {
    setTestingCdn(true);
    setCdnResult(null);
    const res = await testAssetUrl(sampleResolvedGlb);
    setCdnResult(res);
    setTestingCdn(false);
  };

  const handleTestGitHub = async () => {
    setTestingProvider(true);
    setProviderResult(null);
    const res = await testGitHubConnection(config.hosting.githubSync, secrets.githubToken);
    setProviderResult(res);
    setTestingProvider(false);
  };

  const handleTestCustomApi = async () => {
    setTestingProvider(true);
    setProviderResult(null);
    const res = await testCustomApiConnection(config.hosting.customApi, secrets.apiToken);
    setProviderResult(res);
    setTestingProvider(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Medya / CDN Base URL */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Cloud className="w-5 h-5 text-cyan-400" />
          <div>
            <h2 className="font-orbitron font-bold text-sm text-cyan-300">
              MEDYA &amp; CDN SUNUCU ADRESİ (ASSET BASE URL)
            </h2>
            <p className="text-xs text-slate-400">
              Boş bırakıldığında tüm 3D modeller ve görseller sitenin kendi sunucusundan okunur. Cloudflare R2, S3 veya
              ayrı bir medya sunucusuna geçtiğinizde sadece bu adresi değiştirmeniz yeterlidir.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={config.hosting.assetBaseUrl}
              onChange={(e) => updateHosting('assetBaseUrl', e.target.value)}
              placeholder="Örn: https://assets.teknosanatakademi.com (Yerel için boş bırakın)"
              className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs font-mono text-slate-100"
            />
            <button
              type="button"
              onClick={handleTestCdn}
              disabled={testingCdn}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-cyan-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              {testingCdn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Server className="w-3.5 h-3.5" />}
              <span>Bağlantı Testi</span>
            </button>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs font-mono space-y-1">
            <div className="text-slate-400">Örnek Çözümlenen Model Adresi:</div>
            <div className="text-cyan-400 break-all">{sampleResolvedGlb}</div>
          </div>

          {cdnResult && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                cdnResult.ok
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                  : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
              }`}
            >
              {cdnResult.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>{cdnResult.message}</span>
            </div>
          )}
        </div>
      </section>

      {/* Depolama & Yayınlama Adaptörü */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Server className="w-5 h-5 text-indigo-400" />
          <div>
            <h2 className="font-orbitron font-bold text-sm text-indigo-300">
              DEPOLAMA &amp; YAYINLAMA ADAPTÖRÜ (ZERO LOCK-IN)
            </h2>
            <p className="text-xs text-slate-400">
              Hosting altyapınız değiştiğinde kod düzenlemeden kayıt yöntemini buradan değiştirebilirsiniz.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PROVIDERS.map((p) => {
            const active = config.hosting.storageProvider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setProviderResult(null);
                  updateHosting('storageProvider', p.id);
                }}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-indigo-500/15 border-indigo-400 text-slate-100'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-mono font-bold text-xs">
                  {p.icon}
                  <span>{p.title}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">{p.subtitle}</p>
              </button>
            );
          })}
        </div>

        {/* Statik Mod Detayları */}
        {config.hosting.storageProvider === 'static' && (
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3 text-xs">
            <p className="text-slate-300 leading-relaxed">
              Statik modda düzenlemeler önce tarayıcıda canlı önizlenir. Tüm ziyaretçiler için kalıcı yayınlamak üzere
              güncel <code className="text-cyan-300">site-config.json</code> dosyasını indirip sunucunuzdaki{' '}
              <code className="text-cyan-300">config/site-config.json</code> dosyasıyla değiştirin.
            </p>
            <button
              type="button"
              onClick={() => downloadSiteConfigJson(config)}
              className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <HardDriveDownload className="w-4 h-4" />
              <span>site-config.json İndir</span>
            </button>
          </div>
        )}

        {/* GitHub Sync Detayları */}
        {config.hosting.storageProvider === 'github' && (
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <div>
                <label className="block text-slate-400 mb-1">GitHub Sahip / Org (Owner)</label>
                <input
                  type="text"
                  value={config.hosting.githubSync.owner}
                  onChange={(e) =>
                    updateHosting('githubSync', { ...config.hosting.githubSync, owner: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Repo Adı</label>
                <input
                  type="text"
                  value={config.hosting.githubSync.repo}
                  onChange={(e) =>
                    updateHosting('githubSync', { ...config.hosting.githubSync, repo: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Branch</label>
                <input
                  type="text"
                  value={config.hosting.githubSync.branch}
                  onChange={(e) =>
                    updateHosting('githubSync', { ...config.hosting.githubSync, branch: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Konfigürasyon Dosya Yolu</label>
                <input
                  type="text"
                  value={config.hosting.githubSync.configPath}
                  onChange={(e) =>
                    updateHosting('githubSync', { ...config.hosting.githubSync, configPath: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-amber-300 mb-1 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>GitHub Fine-Grained Token (Sadece bu tarayıcı oturumunda tutulur, JSON'a yazılmaz)</span>
                </label>
                <input
                  type="password"
                  value={secrets.githubToken}
                  onChange={(e) => onSecretsChange({ ...secrets, githubToken: e.target.value })}
                  placeholder="github_pat_..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestGitHub}
              disabled={testingProvider}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              {testingProvider ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Github className="w-3.5 h-3.5" />}
              <span>GitHub Bağlantısını Test Et</span>
            </button>
          </div>
        )}

        {/* Custom API Detayları */}
        {config.hosting.storageProvider === 'custom_api' && (
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div className="sm:col-span-2">
                <label className="block text-slate-400 mb-1">API Endpoint URL</label>
                <input
                  type="url"
                  value={config.hosting.customApi.endpointUrl}
                  onChange={(e) =>
                    updateHosting('customApi', { ...config.hosting.customApi, endpointUrl: e.target.value })
                  }
                  placeholder="https://api.teknosanatakademi.com/ship-config"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">HTTP Metodu</label>
                <select
                  value={config.hosting.customApi.method}
                  onChange={(e) =>
                    updateHosting('customApi', {
                      ...config.hosting.customApi,
                      method: e.target.value as 'PUT' | 'POST',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                >
                  <option value="PUT">PUT</option>
                  <option value="POST">POST</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Yetki Başlığı (Header)</label>
                <input
                  type="text"
                  value={config.hosting.customApi.authHeaderName}
                  onChange={(e) =>
                    updateHosting('customApi', { ...config.hosting.customApi, authHeaderName: e.target.value })
                  }
                  placeholder="Authorization"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-amber-300 mb-1 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>API Anahtarı / Bearer Token (Sadece oturumda saklanır, JSON'a yazılmaz)</span>
                </label>
                <input
                  type="password"
                  value={secrets.apiToken}
                  onChange={(e) => onSecretsChange({ ...secrets, apiToken: e.target.value })}
                  placeholder="Bearer ..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestCustomApi}
              disabled={testingProvider}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              {testingProvider ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Webhook className="w-3.5 h-3.5" />}
              <span>API Bağlantısını Test Et</span>
            </button>
          </div>
        )}

        {providerResult && (
          <div
            className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
              providerResult.ok
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/50 border-red-500/40 text-red-200'
            }`}
          >
            {providerResult.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{providerResult.message}</span>
          </div>
        )}
      </section>
    </div>
  );
};
