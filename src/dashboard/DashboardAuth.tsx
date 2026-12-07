import React, { useEffect, useState } from 'react';
import { Lock, ArrowLeft, ShieldCheck, AlertCircle, Rocket, ShieldAlert, KeyRound } from 'lucide-react';
import { hashPasswordSalted, verifyPasswordHash } from '../utils/crypto';

interface DashboardAuthProps {
  expectedPasswordHash: string;
  academyName: string;
  onAuthenticated: () => void;
  onFirstTimeSetup: (newSaltedHash: string) => void;
  onBackToViewer: () => void;
}

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

export const DashboardAuth: React.FC<DashboardAuthProps> = ({
  expectedPasswordHash,
  academyName,
  onAuthenticated,
  onFirstTimeSetup,
  onBackToViewer,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);

  const envHash = (import.meta.env.VITE_ADMIN_PASSWORD_HASH as string | undefined)?.trim() || '';
  const effectiveHash = envHash || expectedPasswordHash.trim();

  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  useEffect(() => {
    if (lockSecondsLeft <= 0) return;
    const timer = setTimeout(() => setLockSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [lockSecondsLeft]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockSecondsLeft > 0) return;

    setError('');
    setIsVerifying(true);
    try {
      const ok = await verifyPasswordHash(password, effectiveHash);
      if (ok) {
        setFailedAttempts(0);
        onAuthenticated();
      } else {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= MAX_ATTEMPTS) {
          setLockSecondsLeft(LOCKOUT_SECONDS);
          setFailedAttempts(0);
          setError(`Çok fazla hatalı deneme. Güvenlik nedeniyle ${LOCKOUT_SECONDS} saniye bekleyin.`);
        } else {
          setError(`Şifre hatalı (${MAX_ATTEMPTS - nextAttempts} deneme hakkı kaldı).`);
        }
      }
    } catch {
      setError('Doğrulama sırasında beklenmeyen bir hata oluştu.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleFirstSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Yönetici şifresi en az 8 karakter olmalıdır.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Şifreler birbiriyle eşleşmiyor.');
      return;
    }

    setIsVerifying(true);
    try {
      const saltedHash = await hashPasswordSalted(password);
      onFirstTimeSetup(saltedHash);
      onAuthenticated();
    } catch {
      setError('Şifre özeti oluşturulurken hata oluştu.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="h-screen w-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-4 select-text overflow-y-auto bg-sci-fi-grid">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900/95 backdrop-blur-xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center text-sky-400">
              <Rocket className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-orbitron font-semibold text-base text-white">
                {academyName || 'TeknoSanat Akademi'}
              </h1>
              <p className="text-xs text-slate-400">Yönetim Paneli Güvenliği</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToViewer}
            className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>3D Gemi</span>
          </button>
        </div>

        {/* Case 1: No hash configured on public/non-localhost domain -> Locked */}
        {!effectiveHash && !isLocalhost && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-500/30 text-xs text-amber-100 space-y-2 leading-relaxed">
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Yönetim Paneli Güvenlik Nedeniyle Kilitli</span>
              </div>
              <p>
                Bu yayında henüz bir yönetici şifre özeti tanımlanmamış. Yetkisiz erişimi engellemek için dış
                domainlerde ilk kurulum devre dışıdır.
              </p>
              <p className="text-amber-200/85">
                Yerelde <code>npm run hash-password</code> çalıştırıp üretilen özeti{' '}
                <code>VITE_ADMIN_PASSWORD_HASH</code> ortam değişkenine veya{' '}
                <code>config/site-config.json</code> dosyasına ekleyin.
              </p>
            </div>
          </div>
        )}

        {/* Case 2: No hash configured on localhost -> Secure First-Time Setup */}
        {!effectiveHash && isLocalhost && (
          <form onSubmit={handleFirstSetupSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-sky-950/40 border border-sky-500/30 text-xs text-sky-100 leading-relaxed">
              <div className="font-semibold text-sky-300 flex items-center gap-1.5 mb-1">
                <KeyRound className="w-3.5 h-3.5" />
                <span>İlk Kurulum — Yönetici Şifresi Belirleyin</span>
              </div>
              Repoda varsayılan şifre tutulmaz. Yalnızca yerel geliştirme ortamında ilk şifrenizi belirleyebilirsiniz.
            </div>

            <div>
              <label htmlFor="setup-password" className="block text-xs text-slate-400 mb-1.5">
                Yeni Yönetici Şifresi (En az 8 karakter)
              </label>
              <input
                id="setup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                autoFocus
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-sky-500 focus:outline-none text-sm text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="setup-confirm" className="block text-xs text-slate-400 mb-1.5">
                Şifre (Tekrar)
              </label>
              <input
                id="setup-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-sky-500 focus:outline-none text-sm text-slate-100"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isVerifying || !password || !confirmPassword}
              className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isVerifying ? 'Oluşturuluyor...' : 'Şifreyi Kaydet ve Panele Gir'}</span>
            </button>
          </form>
        )}

        {/* Case 3: Hash configured -> Standard Login with Brute-Force Protection */}
        {effectiveHash && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-password" className="block text-xs text-slate-400 mb-1.5">
                Yönetici Şifresi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoFocus
                  required
                  disabled={lockSecondsLeft > 0}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-sky-500 focus:outline-none text-sm text-slate-100 disabled:opacity-50"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>
                  {lockSecondsLeft > 0
                    ? `Güvenlik kilidi aktif: ${lockSecondsLeft} saniye bekleyin.`
                    : error}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isVerifying || !password || lockSecondsLeft > 0}
              className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {lockSecondsLeft > 0
                  ? `Kilitli (${lockSecondsLeft}s)`
                  : isVerifying
                  ? 'Doğrulanıyor...'
                  : 'Panele Giriş Yap'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
