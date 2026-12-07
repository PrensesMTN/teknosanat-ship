export type ThemeMode = 'dark' | 'light';

export interface RoomPosition {
  x: number;
  y: number;
  z: number;
}

export interface RoomSize {
  x: number;
  y: number;
  z: number;
}

export type RoomType =
  | 'hangar'
  | 'kopru'
  | 'kafe'
  | 'wc'
  | 'makine'
  | 'tanitim'
  | 'kiler'
  | 'kosk'
  | 'seyir'
  | 'sinif';

export type InteriorScanMode = 'procedural' | 'glb' | 'panorama360' | 'embed';

export interface RoomScanConfig {
  mode: InteriorScanMode;
  glbUrl?: string;
  panoramaUrl?: string;
  embedUrl?: string;
  initialYaw?: number;
  scale?: number;
  notes?: string;
}

export interface RoomData {
  id: string;
  title: string;
  subtitle: string;
  badgeIcon: string;
  pos: RoomPosition;
  size: RoomSize;
  color: string;
  capacity: string;
  doors?: string[];
  desc: string;
  features: string[];
  img: string;
  type: RoomType;
  visible?: boolean;
  scan?: RoomScanConfig;
}

export interface DoorConnection {
  from: string;
  to: string;
  pos?: RoomPosition;
  label?: string;
}

export type StorageProviderType = 'static' | 'github' | 'custom_api';

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  configPath: string;
}

export interface CustomApiConfig {
  endpointUrl: string;
  method: 'PUT' | 'POST';
  authHeaderName: string;
}

export interface HostingConfig {
  assetBaseUrl: string;
  publicSiteUrl: string;
  storageProvider: StorageProviderType;
  githubSync: GitHubSyncConfig;
  customApi: CustomApiConfig;
}

export interface BrandingConfig {
  siteTitle: string;
  academyName: string;
  subtitle: string;
  logoUrl: string;
  defaultTheme: ThemeMode;
  showConceptButton: boolean;
  showDashboardLink: boolean;
}

export interface ExteriorModelConfig {
  hullGlbUrl: string;
  conceptImageUrl: string;
  scale: number;
  enableConceptOverlay: boolean;
}

export interface SecurityConfig {
  adminPasswordHash: string;
}

export interface SiteConfig {
  version: number;
  updatedAt: string;
  branding: BrandingConfig;
  exterior: ExteriorModelConfig;
  hosting: HostingConfig;
  security: SecurityConfig;
  rooms: Record<string, RoomData>;
  doorConnections: DoorConnection[];
}

export interface HotspotCoordinate {
  key: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface SessionSecrets {
  githubToken: string;
  apiToken: string;
}
