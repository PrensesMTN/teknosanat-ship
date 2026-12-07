import React, { useState } from 'react';
import { Palette, Box, CheckCircle2, AlertTriangle, Loader2, ExternalLink } from 'lucide-react';
import { SiteConfig } from '../../types';
import { resolveAssetUrl } from '../../services/assetResolver';
import { ConnectionTestResult, testAssetUrl } from '../../services/storageAdapters';

interface BrandingTabProps {
  config: SiteConfig;
  onChange: (next: SiteConfig) => void;
}

export const BrandingTab: React.FC<BrandingTabProps> = ({ config, onChange }) => {
  const [testingModel, setTestingModel] = useState(false);
  const [modelTestResult, setModelTestResult] = useState<ConnectionTestResult | null>(null);

  const updateBranding = <K extends keyof SiteConfig['branding']>(
    field: K,
    value: SiteConfig['branding'][K]
  ) => {
    onChange({
      ...config,
      branding: {
        ...config.branding,
        [field]: value,
      },
    });
  };

  const updateExterior = <K extends keyof SiteConfig['exterior']>(
    field: K,
    value: SiteConfig['exterior'][K]
  ) => {
    onChange({
      ...config,
      exterior: {
        ...config.exterior,
        [field]: value,
      },
    });
  };

  const resolvedGlbUrl = resolveAssetUrl(config.exterior.hullGlbUrl, config.hosting.assetBaseUrl);
  const resolvedConceptUrl = resolveAssetUrl(config.exterior.conceptImageUrl, config.hosting.assetBaseUrl);
  const resolvedLogoUrl = resolveAssetUrl(config.branding.logoUrl, config.hosting.assetBaseUrl);

  const handleTestExteriorModel = async () => {
    setTestingModel(true);
    setModelTestResult(null);
    const res = await testAssetUrl(resolvedGlbUrl);
    setModelTestResult(res);
    setTestingModel(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Marka ve Görünüm */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Palette className="w-5 h-5 text-cyan-400" />
          <div>
            <h2 className="font-orbitron font-bold text-sm text-cyan-300">MARKA &amp; ARAYÜZ AYARLARI</h2>
            <p className="text-xs text-slate-400">Akademi başlıkları, logo ve ziyaretçilere açılan varsayılan görünüm tercihleri.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">Akademi / Kurum Adı</label>
            <input
              type="text"
              value={config.branding.academyName}
              onChange={(e) => updateBranding('academyName', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">Üst Rozet Alt Başlığı</label>
            <input
              type="text"
              value={config.branding.subtitle}
              onChange={(e) => updateBranding('subtitle', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-mono text-slate-400 mb-1">Tarayıcı Sekme Başlığı (SEO Title)</label>
            <input
              type="text"
              value={config.branding.siteTitle}
              onChange={(e) => updateBranding('siteTitle', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-mono text-slate-400 mb-1">
              Logo URL (Opsiyonel — boş bırakılırsa roket ikonu kullanılır)
            </label>
            <div className="flex gap-3 items-center">
              <input
                type="text"
                value={config.branding.logoUrl}
                onChange={(e) => updateBranding('logoUrl', e.target.value)}
                placeholder="https://... veya assets/logo.png"
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100 font-mono text-xs"
              />
              {resolvedLogoUrl && (
                <img
                  src={resolvedLogoUrl}
                  alt="Logo Önizleme"
                  className="w-10 h-10 rounded-lg border border-slate-700 object-contain bg-slate-950 p-1"
                />
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-mono text-slate-400 mb-1">Varsayılan Tema</label>
            <select
              value={config.branding.defaultTheme}
              onChange={(e) => updateBranding('defaultTheme', e.target.value as 'dark' | 'light')}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100"
            >
              <option value="dark">Karanlık Uzay (Dark)</option>
              <option value="light">Aydınlık Tersane (Light)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.branding.showConceptButton}
              onChange={(e) => updateBranding('showConceptButton', e.target.checked)}
              className="accent-cyan-500 w-4 h-4"
            />
            <span className="text-xs text-slate-200">Üst barda "Konsept Görsel" butonunu göster</span>
          </label>

          <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.branding.showDashboardLink}
              onChange={(e) => updateBranding('showDashboardLink', e.target.checked)}
              className="accent-cyan-500 w-4 h-4"
            />
            <span className="text-xs text-slate-200">
              Üst barda "Yönetim" kısayolunu göster (gizlense bile <code>#/dashboard</code> ile açılır)
            </span>
          </label>
        </div>
      </section>

      {/* Dış Gemi 3D Modeli */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Box className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="font-orbitron font-bold text-sm text-amber-300">DIŞ GEMİ 3D MODELİ &amp; KONSEPT KAPLAMA</h2>
            <p className="text-xs text-slate-400">
              Göreli yollar (<code className="text-cyan-300">models/spaceship_hull.glb</code>) otomatik olarak aktif sunucuya veya CDN adresine bağlanır.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="sm:col-span-2">
            <label className="block text-xs font-mono text-slate-400 mb-1">Dış Gövde 3D Modeli (.glb / .gltf URL veya göreli yol)</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={config.exterior.hullGlbUrl}
                onChange={(e) => updateExterior('hullGlbUrl', e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleTestExteriorModel}
                disabled={testingModel}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-cyan-300 flex items-center justify-center gap-2 cursor-pointer"
              >
                {testingModel ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                <span>Model Erişim Testi</span>
              </button>
            </div>
            <p className="mt-1 text-[11px] font-mono text-slate-500 break-all">
              Çözümlenen Adres: <span className="text-cyan-400">{resolvedGlbUrl}</span>
            </p>
            {modelTestResult && (
              <div
                className={`mt-2 p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                  modelTestResult.ok
                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                    : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                }`}
              >
                {modelTestResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <span>{modelTestResult.message}</span>
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-mono text-slate-400 mb-1">Konsept Doku Görseli (Transparan PNG)</label>
            <input
              type="text"
              value={config.exterior.conceptImageUrl}
              onChange={(e) => updateExterior('conceptImageUrl', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100 font-mono text-xs"
            />
            <p className="mt-1 text-[11px] font-mono text-slate-500 break-all">
              Çözümlenen Adres: <span className="text-cyan-400">{resolvedConceptUrl}</span>
            </p>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">Model Ölçeği (Scale)</label>
            <input
              type="number"
              step="0.05"
              min="0.1"
              max="5"
              value={config.exterior.scale}
              onChange={(e) => updateExterior('scale', parseFloat(e.target.value) || 1)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-slate-100 font-mono"
            />
          </div>

          <div className="flex items-end">
            <label className="w-full flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={config.exterior.enableConceptOverlay}
                onChange={(e) => updateExterior('enableConceptOverlay', e.target.checked)}
                className="accent-amber-500 w-4 h-4"
              />
              <span className="text-xs text-slate-200">3D gövde üzerinde transparan çizim katmanı açık</span>
            </label>
          </div>
        </div>
      </section>
    </div>
  );
};
