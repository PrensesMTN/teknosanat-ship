import { DEFAULT_SITE_CONFIG } from '../config/defaultConfig';
import { DoorConnection, RoomData, SiteConfig } from '../types';
import { formatHexColor } from '../utils/color';
import { isValidPasswordHash } from '../utils/crypto';

const DRAFT_STORAGE_KEY = 'teknosanat_draft_config_v1';

export type ConfigSource = 'server' | 'draft' | 'fallback';

export interface LoadedConfigResult {
  config: SiteConfig;
  serverConfig: SiteConfig;
  source: ConfigSource;
}

function cloneConfig<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeRoom(key: string, rawRoom: Partial<RoomData>): RoomData {
  const fallbackRoom = DEFAULT_SITE_CONFIG.rooms[key];
  return {
    id: rawRoom.id || fallbackRoom?.id || key,
    title: rawRoom.title || fallbackRoom?.title || key.toUpperCase(),
    subtitle: rawRoom.subtitle ?? fallbackRoom?.subtitle ?? '',
    badgeIcon: rawRoom.badgeIcon || fallbackRoom?.badgeIcon || 'shuttle-space',
    pos: {
      x: Number(rawRoom.pos?.x ?? fallbackRoom?.pos.x ?? 0),
      y: Number(rawRoom.pos?.y ?? fallbackRoom?.pos.y ?? 1),
      z: Number(rawRoom.pos?.z ?? fallbackRoom?.pos.z ?? 0),
    },
    size: {
      x: Number(rawRoom.size?.x ?? fallbackRoom?.size.x ?? 4),
      y: Number(rawRoom.size?.y ?? fallbackRoom?.size.y ?? 2),
      z: Number(rawRoom.size?.z ?? fallbackRoom?.size.z ?? 3),
    },
    color: formatHexColor(rawRoom.color ?? fallbackRoom?.color ?? '#06b6d4'),
    capacity: rawRoom.capacity ?? fallbackRoom?.capacity ?? '10 Kişi',
    doors: Array.isArray(rawRoom.doors) ? rawRoom.doors : fallbackRoom?.doors ?? [],
    desc: rawRoom.desc ?? fallbackRoom?.desc ?? '',
    features: Array.isArray(rawRoom.features) ? rawRoom.features : fallbackRoom?.features ?? [],
    img: rawRoom.img ?? fallbackRoom?.img ?? '',
    type: rawRoom.type || fallbackRoom?.type || 'kopru',
    visible: rawRoom.visible ?? true,
    scan: {
      mode: rawRoom.scan?.mode || 'procedural',
      glbUrl: rawRoom.scan?.glbUrl || '',
      panoramaUrl: rawRoom.scan?.panoramaUrl || '',
      embedUrl: rawRoom.scan?.embedUrl || '',
      initialYaw: Number(rawRoom.scan?.initialYaw ?? 0),
      scale: Number(rawRoom.scan?.scale ?? 1),
      notes: rawRoom.scan?.notes || '',
    },
  };
}

export function normalizeSiteConfig(raw: unknown): SiteConfig {
  const base = cloneConfig(DEFAULT_SITE_CONFIG);
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const input = raw as Partial<SiteConfig>;

  const normalizedRooms: Record<string, RoomData> = {};
  if (input.rooms && typeof input.rooms === 'object') {
    Object.entries(input.rooms).forEach(([key, roomVal]) => {
      if (roomVal && typeof roomVal === 'object') {
        normalizedRooms[key] = normalizeRoom(key, roomVal);
      }
    });
  }

  const rooms = Object.keys(normalizedRooms).length > 0 ? normalizedRooms : base.rooms;

  const doorConnections: DoorConnection[] = Array.isArray(input.doorConnections)
    ? input.doorConnections
        .filter((c): c is DoorConnection => {
          if (!c || typeof c.from !== 'string' || typeof c.to !== 'string') return false;
          const fromOk = c.from === 'corridor' || Boolean(rooms[c.from]);
          const toOk = c.to === 'corridor' || Boolean(rooms[c.to]);
          return fromOk && toOk;
        })
        .map((c) => ({
          from: c.from,
          to: c.to,
          ...(c.pos && typeof c.pos.x === 'number' && typeof c.pos.y === 'number' && typeof c.pos.z === 'number'
            ? { pos: { x: Number(c.pos.x), y: Number(c.pos.y), z: Number(c.pos.z) } }
            : {}),
          ...(typeof c.label === 'string' && c.label ? { label: c.label } : {}),
        }))
    : base.doorConnections;

  return {
    version: Number(input.version ?? base.version),
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : base.updatedAt,
    branding: {
      ...base.branding,
      ...(input.branding || {}),
    },
    exterior: {
      ...base.exterior,
      ...(input.exterior || {}),
      scale: Number(input.exterior?.scale ?? base.exterior.scale),
    },
    hosting: {
      ...base.hosting,
      ...(input.hosting || {}),
      githubSync: {
        ...base.hosting.githubSync,
        ...(input.hosting?.githubSync || {}),
      },
      customApi: {
        ...base.hosting.customApi,
        ...(input.hosting?.customApi || {}),
      },
    },
    security: {
      adminPasswordHash: isValidPasswordHash(input.security?.adminPasswordHash)
        ? input.security!.adminPasswordHash.trim().toLowerCase()
        : '',
    },
    rooms,
    doorConnections,
  };
}

export function getLocalDraftConfig(): SiteConfig | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeSiteConfig(parsed);
  } catch {
    return null;
  }
}

export function saveLocalDraftConfig(config: SiteConfig): void {
  const stamped: SiteConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(stamped));
}

export function clearLocalDraftConfig(): void {
  localStorage.removeItem(DRAFT_STORAGE_KEY);
}

export function validateSiteConfig(data: unknown): { valid: boolean; error?: string; config?: SiteConfig } {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, error: 'Geçersiz JSON yapısı: kök nesne bekleniyor.' };
  }
  const obj = data as Record<string, unknown>;
  if (!obj.rooms || typeof obj.rooms !== 'object' || Object.keys(obj.rooms).length === 0) {
    return { valid: false, error: 'Konfigürasyonda en az bir oda ("rooms") bulunmalıdır.' };
  }
  if (!obj.branding || typeof obj.branding !== 'object') {
    return { valid: false, error: 'Konfigürasyonda "branding" alanı eksik.' };
  }
  return { valid: true, config: normalizeSiteConfig(data) };
}

export async function loadSiteConfig(): Promise<LoadedConfigResult> {
  const configUrl = (import.meta.env.VITE_CONFIG_URL as string | undefined)?.trim() || './config/site-config.json';
  let serverConfig = cloneConfig(DEFAULT_SITE_CONFIG);
  let loadedFromServer = false;

  try {
    const response = await fetch(configUrl, { cache: 'no-store' });
    if (response.ok) {
      const json = await response.json();
      serverConfig = normalizeSiteConfig(json);
      loadedFromServer = true;
    }
  } catch {
    // Offline or missing file: gracefully fall back to DEFAULT_SITE_CONFIG
  }

  const draft = getLocalDraftConfig();
  if (draft) {
    if (draft.version < serverConfig.version) {
      clearLocalDraftConfig();
    } else {
      return {
        config: draft,
        serverConfig,
        source: 'draft',
      };
    }
  }

  return {
    config: serverConfig,
    serverConfig,
    source: loadedFromServer ? 'server' : 'fallback',
  };
}

export function serializeSiteConfig(config: SiteConfig): string {
  const clean: SiteConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  return JSON.stringify(clean, null, 2);
}

export function downloadSiteConfigJson(config: SiteConfig, filename = 'site-config.json'): void {
  const json = serializeSiteConfig(config);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
