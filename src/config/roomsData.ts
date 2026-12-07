import { DEFAULT_SITE_CONFIG } from './defaultConfig';
import { DoorConnection, RoomData } from '../types';

export const ROOMS_DATA: Record<string, RoomData> = DEFAULT_SITE_CONFIG.rooms;
export const DOOR_CONNECTIONS: DoorConnection[] = DEFAULT_SITE_CONFIG.doorConnections;
