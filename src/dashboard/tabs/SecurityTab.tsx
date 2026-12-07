import React, { useRef, useState } from 'react';
import {
  Shield,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Copy,
  Check,
} from 'lucide-react';
import { SiteConfig } from '../../types';
import { DEFAULT_SITE_CONFIG } from '../../config/defaultConfig';
import {
  clearLocalDraftConfig,
  downloadSiteConfigJson,
  validateSiteConfig,
} from '../../services/configService';
import { hashPasswordSalted, verifyPasswordHash } from '../../utils/crypto';

interface SecurityTabProps {
  config: SiteConfig;
  serverConfig: SiteConfig;
  hasDraft: boolean;
  onChange: (next: SiteConfig) => void;
  onDiscardDraft: () => void;
}

export const SecurityTab: React.FC<SecurityTabProps> = ({
  config,
  serverConfig,
  hasDraft,
  onChange,
  onDiscardDraft,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwStatus, setPwStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  const hasExistingHash = Boolean(config.security.adminPasswordHash?.trim());

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwStatus(null);

    if (newPw.length < 8) {
      setPwStatus({ ok: false, msg: 'Yeni şifre en az 8 karakter olmalıdır.' });
      return;
    }
    if (newPw !== confirmPw) {
      setPwStatus({ ok: false, msg: 'Yeni şifreler birbiriyle eşleşmiyor.' });
      return;
    }

    if (hasExistingHash) {
      const ok = await verifyPasswordHash(currentPw, config.security.adminPasswordHash);
      if (!ok) {
        setPwStatus({ ok: false, msg: 'Mevcut yönetici şifresi hatalı.' });
        return;
      }
    }

    const nextHash = await hashPasswordSalted(newPw);
    onChange({
      ...config,
      security: {
        ...config.security,
        adminPasswordHash: nextHash,
      },
    });
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setPwStatus({
      ok: true,
      msg: 'Tuzlanmış şifre özeti güncellendi. Kalıcı olması için sağ üstten "KAYDET / YAYINLA" butonunu çalıştırın.',
    });
  };

  const handleCopyHash = async () => {
    if (!config.security.adminPasswordHash) return;
    try {
      await navigator.clipboard.writeText(config.security.adminPasswordHash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validation = validateSiteConfig(parsed);
      if (!validation.valid || !validation.config) {
        setImportStatus({ ok: false, msg: validation.error || 'Geçersiz JSON dosyası.' });
      } else {
        onChange(validation.config);
        setImportStatus({
          ok: true,
          msg: `"${file.name}" başarıyla içe aktarıldı (${Object.keys(validation.config.rooms).length} sektör).`,
        });
      }
    } catch (err) {
      setImportStatus({
        ok: false,
        msg: `JSON okunamadı: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`,
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleResetToFactory = () => {
    if (
      !window.confirm(
        'Tüm oda, marka ve sunucu ayarlarını fabrika varsayılanlarına döndürmek istiyor musunuz? (Mevcut şifre özeti korunur)'
      )
    ) {
      return;
    }
    const fresh: SiteConfig = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG)) as SiteConfig;
    fresh.security.adminPasswordHash = config.security.adminPasswordHash;
    onChange(fresh);
    setImportStatus({ ok: true, msg: 'Fabrika varsayılan ayarları yüklendi.' });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Şifre Değiştirme */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Shield className="w-5 h-5 text-sky-400" />
          <div>
            <h2 className="font-orbitron font-bold text-sm text-white">Yönetici Güvenliği</h2>
            <p className="text-xs text-slate-400">
              Şifreniz rastgele tuzlanmış (salted) SHA-256 özeti olarak saklanır; düz metin hiçbir dosyaya yazılmaz.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
          {hasExistingHash && (
            <div>
              <label className="block text-slate-400 mb-1">Mevcut Şifre</label>
              <input
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
              />
            </div>
          )}
          <div>
            <label className="block text-slate-400 mb-1">Yeni Şifre (min. 8)</label>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Yeni Şifre (Tekrar)</label>
            <input
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
            >
              Şifreyi Güncelle
            </button>
            {pwStatus && (
              <div
                className={`flex items-center gap-1.5 text-xs ${
                  pwStatus.ok ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {pwStatus.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{pwStatus.msg}</span>
              </div>
            )}
          </div>
        </form>

        {config.security.adminPasswordHash && (
          <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs font-mono">
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Aktif Özet (VITE_ADMIN_PASSWORD_HASH için kopyalayabilirsiniz)</span>
              <button
                type="button"
                onClick={handleCopyHash}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                {copiedHash ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedHash ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
            </div>
            <div className="text-[11px] text-sky-300 break-all">{config.security.adminPasswordHash}</div>
          </div>
        )}
      </section>

      {/* Yedekleme & Geri Yükleme */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="border-b border-slate-800 pb-3">
          <h3 className="font-orbitron font-bold text-sm text-white">Yedekleme &amp; Taşıma</h3>
          <p className="text-xs text-slate-400 mt-1">
            Tüm kampüs verisini tek JSON dosyası olarak yedekleyip farklı bir sunucuya taşıyabilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-xs font-mono">
          <button
            type="button"
            onClick={() => downloadSiteConfigJson(config)}
            className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Tam Konfigürasyonu İndir (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>JSON Dosyasından Geri Yükle</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          {hasDraft && (
            <button
              type="button"
              onClick={() => {
                clearLocalDraftConfig();
                onDiscardDraft();
                setImportStatus({ ok: true, msg: 'Yerel taslak temizlendi, sunucu verisine dönüldü.' });
              }}
              className="px-4 py-2.5 rounded-lg bg-amber-950/50 hover:bg-amber-900/50 border border-amber-500/40 text-amber-200 flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Yerel Taslağı Temizle (Sunucu Verisine Dön)</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetToFactory}
            className="px-4 py-2.5 rounded-lg bg-red-950/40 hover:bg-red-900/50 border border-red-500/40 text-red-200 flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Fabrika Varsayılanlarına Sıfırla</span>
          </button>
        </div>

        {importStatus && (
          <div
            className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
              importStatus.ok
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/50 border-red-500/40 text-red-200'
            }`}
          >
            {importStatus.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{importStatus.msg}</span>
          </div>
        )}
      </section>
    </div>
  );
};
