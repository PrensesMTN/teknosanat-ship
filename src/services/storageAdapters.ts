import { CustomApiConfig, GitHubSyncConfig, SessionSecrets, SiteConfig } from '../types';
import { clearLocalDraftConfig, saveLocalDraftConfig, serializeSiteConfig } from './configService';

const SESSION_SECRETS_KEY = 'teknosanat_session_secrets_v1';

export interface PublishResult {
  ok: boolean;
  provider: SiteConfig['hosting']['storageProvider'];
  message: string;
  details?: string;
}

export interface ConnectionTestResult {
  ok: boolean;
  status?: number;
  message: string;
}

export function getSessionSecrets(): SessionSecrets {
  try {
    const raw = sessionStorage.getItem(SESSION_SECRETS_KEY);
    if (!raw) return { githubToken: '', apiToken: '' };
    const parsed = JSON.parse(raw) as Partial<SessionSecrets>;
    return {
      githubToken: typeof parsed.githubToken === 'string' ? parsed.githubToken : '',
      apiToken: typeof parsed.apiToken === 'string' ? parsed.apiToken : '',
    };
  } catch {
    return { githubToken: '', apiToken: '' };
  }
}

export function setSessionSecrets(secrets: SessionSecrets): void {
  sessionStorage.setItem(SESSION_SECRETS_KEY, JSON.stringify(secrets));
}

export function clearSessionSecrets(): void {
  sessionStorage.removeItem(SESSION_SECRETS_KEY);
}

function isSafeApiEndpoint(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr.trim());
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function testAssetUrl(url: string): Promise<ConnectionTestResult> {
  if (!url) {
    return { ok: false, message: 'Test edilecek URL boş.' };
  }
  try {
    let response = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    if (response.status === 405 || response.status === 501) {
      response = await fetch(url, { method: 'GET', cache: 'no-store' });
    }
    if (response.ok) {
      return { ok: true, status: response.status, message: `Erişim başarılı (HTTP ${response.status}).` };
    }
    return {
      ok: false,
      status: response.status,
      message: `Sunucu HTTP ${response.status} yanıtı döndürdü.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Bağlantı veya CORS hatası: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`,
    };
  }
}

export async function testGitHubConnection(
  githubSync: GitHubSyncConfig,
  token: string
): Promise<ConnectionTestResult> {
  if (!githubSync.owner || !githubSync.repo) {
    return { ok: false, message: 'GitHub Owner ve Repo alanları zorunludur.' };
  }
  if (!token.trim()) {
    return { ok: false, message: 'Oturum için bir GitHub Fine-Grained Token girin.' };
  }

  try {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(githubSync.owner)}/${encodeURIComponent(githubSync.repo)}`;
    const response = await fetch(apiUrl, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token.trim()}`,
      },
    });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      return {
        ok: false,
        status: response.status,
        message: `GitHub API hatası (${response.status}): ${(errData as { message?: string }).message || response.statusText}`,
      };
    }
    const repoInfo = (await response.json()) as { full_name?: string; permissions?: { push?: boolean } };
    const pushAllowed = repoInfo.permissions?.push;
    return {
      ok: true,
      status: response.status,
      message: pushAllowed === false
        ? `${repoInfo.full_name} okundu ancak token için yazma (push) yetkisi görünmüyor.`
        : `${repoInfo.full_name} bağlantısı ve yetkisi doğrulandı.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Ağ hatası: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`,
    };
  }
}

export async function testCustomApiConnection(
  customApi: CustomApiConfig,
  apiToken: string
): Promise<ConnectionTestResult> {
  if (!customApi.endpointUrl.trim()) {
    return { ok: false, message: 'Özel API Endpoint URL adresi boş.' };
  }
  if (!isSafeApiEndpoint(customApi.endpointUrl)) {
    return {
      ok: false,
      message: 'Güvenlik nedeniyle Özel API yalnızca HTTPS (veya yerelde localhost) adreslerine izin verir.',
    };
  }
  try {
    const headers: Record<string, string> = {};
    if (apiToken.trim() && customApi.authHeaderName.trim()) {
      headers[customApi.authHeaderName.trim()] = apiToken.trim();
    }
    const response = await fetch(customApi.endpointUrl.trim(), {
      method: 'GET',
      headers,
    });
    if (response.ok) {
      return { ok: true, status: response.status, message: `API erişimi doğrulandı (HTTP ${response.status}).` };
    }
    return {
      ok: false,
      status: response.status,
      message: `API HTTP ${response.status} döndürdü (GET kontrolü).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `API bağlantı / CORS hatası: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`,
    };
  }
}

export async function publishConfig(
  config: SiteConfig,
  secrets: SessionSecrets
): Promise<PublishResult> {
  const provider = config.hosting.storageProvider;
  const jsonBody = serializeSiteConfig(config);

  if (provider === 'static') {
    saveLocalDraftConfig(config);
    return {
      ok: true,
      provider: 'static',
      message: 'Değişiklikler tarayıcı taslağına kaydedildi.',
      details:
        'Tüm ziyaretçiler için yayınlamak üzere "site-config.json İndir" ile dosyayı indirip sunucunuzdaki config/site-config.json dosyasının üzerine yazın.',
    };
  }

  if (provider === 'github') {
    const { owner, repo, branch, configPath } = config.hosting.githubSync;
    const token = secrets.githubToken.trim();

    if (!owner || !repo || !branch || !configPath) {
      return {
        ok: false,
        provider: 'github',
        message: 'GitHub Sync ayarları eksik (owner, repo, branch veya dosya yolu).',
      };
    }
    if (!token) {
      return {
        ok: false,
        provider: 'github',
        message: 'GitHub ile yayınlamak için Sunucu & Hosting sekmesinden oturum tokenı girin.',
      };
    }

    const cleanPath = configPath.replace(/^\/+/, '').trim();
    if (!cleanPath || cleanPath.includes('..') || /[\x00-\x1f]/.test(cleanPath)) {
      return {
        ok: false,
        provider: 'github',
        message: 'Geçersiz GitHub konfigürasyon dosya yolu.',
      };
    }
    const contentsUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${cleanPath}`;

    try {
      let currentSha: string | undefined;
      const getResp = await fetch(`${contentsUrl}?ref=${encodeURIComponent(branch)}`, {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (getResp.ok) {
        const existing = (await getResp.json()) as { sha?: string };
        currentSha = existing.sha;
      } else if (getResp.status !== 404) {
        const err = (await getResp.json().catch(() => ({}))) as { message?: string };
        return {
          ok: false,
          provider: 'github',
          message: `GitHub dosya okuma hatası (${getResp.status}): ${err.message || getResp.statusText}`,
        };
      }

      const putResp = await fetch(contentsUrl, {
        method: 'PUT',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: 'chore(config): update site-config.json via Dashboard',
          content: utf8ToBase64(jsonBody),
          branch,
          ...(currentSha ? { sha: currentSha } : {}),
        }),
      });

      if (!putResp.ok) {
        const err = (await putResp.json().catch(() => ({}))) as { message?: string };
        return {
          ok: false,
          provider: 'github',
          message: `GitHub commit hatası (${putResp.status}): ${err.message || putResp.statusText}`,
        };
      }

      clearLocalDraftConfig();
      return {
        ok: true,
        provider: 'github',
        message: `Değişiklikler ${owner}/${repo} (${branch}) reposuna commit edildi.`,
        details: 'CI/CD tanımlıysa siteniz kısa süre içinde otomatik güncellenecektir.',
      };
    } catch (err) {
      return {
        ok: false,
        provider: 'github',
        message: `GitHub yayınlama hatası: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`,
      };
    }
  }

  // custom_api
  const { endpointUrl, method, authHeaderName } = config.hosting.customApi;
  if (!endpointUrl.trim()) {
    return {
      ok: false,
      provider: 'custom_api',
      message: 'Özel API Endpoint URL alanı boş.',
    };
  }
  if (!isSafeApiEndpoint(endpointUrl)) {
    return {
      ok: false,
      provider: 'custom_api',
      message: 'Güvenlik nedeniyle Özel API yalnızca HTTPS (veya yerelde localhost) adreslerine izin verir.',
    };
  }

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (secrets.apiToken.trim() && authHeaderName.trim()) {
      headers[authHeaderName.trim()] = secrets.apiToken.trim();
    }

    const response = await fetch(endpointUrl.trim(), {
      method: method || 'PUT',
      headers,
      body: jsonBody,
    });

    if (!response.ok) {
      return {
        ok: false,
        provider: 'custom_api',
        message: `Özel API hatası: HTTP ${response.status} (${response.statusText})`,
      };
    }

    clearLocalDraftConfig();
    return {
      ok: true,
      provider: 'custom_api',
      message: 'Konfigürasyon özel API sunucunuza başarıyla kaydedildi.',
    };
  } catch (err) {
    return {
      ok: false,
      provider: 'custom_api',
      message: `API isteği başarısız: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`,
    };
  }
}
