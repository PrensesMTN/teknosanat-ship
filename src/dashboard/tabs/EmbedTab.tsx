import React, { useState } from 'react';
import { Code2, Copy, Check, Globe, ExternalLink } from 'lucide-react';
import { SiteConfig } from '../../types';

interface EmbedTabProps {
  config: SiteConfig;
  onChange: (next: SiteConfig) => void;
}

export const EmbedTab: React.FC<EmbedTabProps> = ({ config, onChange }) => {
  const [width, setWidth] = useState('100%');
  const [height, setHeight] = useState('720px');
  const [themeParam, setThemeParam] = useState<'default' | 'dark' | 'light'>('default');
  const [cleanEmbed, setCleanEmbed] = useState(true);
  const [copied, setCopied] = useState(false);

  const detectedUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://gemi.teknosanatakademi.com/';

  const baseUrl = (config.hosting.publicSiteUrl || detectedUrl).trim().replace(/\/+$/, '');

  const queryParts: string[] = [];
  if (cleanEmbed) queryParts.push('embed=1');
  if (themeParam !== 'default') queryParts.push(`theme=${themeParam}`);
  const escapeHtmlAttr = (val: string) =>
    val
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const safeBaseUrl = /^https?:\/\//i.test(baseUrl) ? baseUrl : detectedUrl.replace(/\/+$/, '');
  const finalSrc = `${safeBaseUrl}/${queryParts.length ? `?${queryParts.join('&')}` : ''}`;

  const iframeCode = `<iframe
  src="${escapeHtmlAttr(finalSrc)}"
  title="${escapeHtmlAttr(config.branding.siteTitle)}"
  width="${escapeHtmlAttr(width)}"
  height="${escapeHtmlAttr(height)}"
  style="border:0;border-radius:12px;overflow:hidden;"
  allow="fullscreen; xr-spatial-tracking"
  loading="lazy"
></iframe>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(iframeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Domain & Embed Üretici */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Code2 className="w-5 h-5 text-cyan-400" />
          <div>
            <h2 className="font-orbitron font-bold text-sm text-cyan-300">
              DOMAIN &amp; IFRAME EMBED KODU ÜRETİCİ
            </h2>
            <p className="text-xs text-slate-400">
              TeknoSanat Akademi ana web sitesine (WordPress, Next.js, özel site vb.) tek satırda gömmek için hazır kod üretin.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
          <div className="sm:col-span-2">
            <label className="block text-slate-400 mb-1">
              Yayındaki Site / Alt Domain URL (Boş bırakılırsa aktif adres algılanır)
            </label>
            <input
              type="url"
              value={config.hosting.publicSiteUrl}
              onChange={(e) =>
                onChange({
                  ...config,
                  hosting: { ...config.hosting, publicSiteUrl: e.target.value },
                })
              }
              placeholder={detectedUrl}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Genişlik (Width)</label>
            <input
              type="text"
              value={width}
              onChange={(e) => setWidth(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Yükseklik (Height)</label>
            <input
              type="text"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Tema Zorlama</label>
            <select
              value={themeParam}
              onChange={(e) => setThemeParam(e.target.value as 'default' | 'dark' | 'light')}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
            >
              <option value="default">Site Varsayılanı</option>
              <option value="dark">Karanlık (Dark)</option>
              <option value="light">Aydınlık (Light)</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="w-full flex items-center gap-2 p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={cleanEmbed}
                onChange={(e) => setCleanEmbed(e.target.checked)}
                className="accent-cyan-500 w-4 h-4"
              />
              <span className="text-slate-200">Temiz Embed Modu (?embed=1 — Yönetim butonunu gizler)</span>
            </label>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400">Oluşturulan HTML Kodu</span>
            <div className="flex items-center gap-2">
              <a
                href={finalSrc}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1 rounded-lg border border-slate-700 hover:border-cyan-500 text-xs font-mono text-slate-300 hover:text-cyan-300 inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Önizle</span>
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Kopyalandı' : 'Kodu Kopyala'}</span>
              </button>
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300 overflow-x-auto select-all">
            {iframeCode}
          </pre>
        </div>
      </section>

      {/* Hosting Taşıma Rehberi Özeti */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Globe className="w-5 h-5 text-emerald-400" />
          <h3 className="font-orbitron font-bold text-sm text-emerald-300">
            HER HANGİ BİR HOSTİNG VEYA ALT DOMAİNE TAŞIMA
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300">
          <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-1">
            <div className="font-mono font-bold text-cyan-300">cPanel / Apache / Nginx / Alt Klasör</div>
            <p className="text-slate-400 leading-relaxed">
              Build çıktısı (<code className="text-slate-200">dist/</code>) göreli yollarla üretilir. Doğrudan{' '}
              <code>gemi.teknosanatakademi.com</code> veya <code>teknosanatakademi.com/gemi/</code> içine atılıp
              ek yapılandırma olmadan çalışır.
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-1">
            <div className="font-mono font-bold text-indigo-300">Cloudflare Pages / Netlify / Vercel</div>
            <p className="text-slate-400 leading-relaxed">
              Build komutu: <code className="text-slate-200">npm run build</code>, Çıktı dizini:{' '}
              <code className="text-slate-200">dist</code>. DNS panelinden CNAME ile istediğiniz alt domaine bağlanır.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
