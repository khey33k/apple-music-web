export type TrackSource = 'itunes' | 'local' | 'telegram' | 'subsonic' | 'jellyfin';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  audioUrl: string;
  duration: number; // seconds
  source: TrackSource;
  genre?: string;
  releaseYear?: string;
  explicit?: boolean;
  albumId?: string;
  artistId?: string;
  trackNumber?: number;
  addedAt?: number;
  /** For local IndexedDB tracks */
  localFileId?: string;
  /** For Telegram Bot tracks */
  telegramFileId?: string;
  telegramChatTitle?: string;
  /** For Navidrome / Subsonic / Jellyfin tracks */
  serverTrackId?: string;
  bitrateKbps?: number;
  audioFormat?: string;
  audioQuality?: 'Lossless' | 'Dolby Atmos' | 'MP3' | 'Aperçu';
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  artworkUrl: string;
  genre?: string;
  releaseYear?: string;
  trackCount?: number;
  explicit?: boolean;
  source: TrackSource;
  tracks?: Track[];
}

export interface ArtistSummary {
  id: string;
  name: string;
  genre?: string;
  artworkUrl: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  createdAt: number;
  gradient: string;
  coverUrl?: string;
}

export interface TelegramChannelRef {
  id: number;
  title: string;
  username?: string;
  lastMessageId?: number;
}

export interface TelegramBotConfig {
  token: string;
  botUsername?: string;
  botName?: string;
  userChatId?: number;
  userChatLabel?: string;
  detectedChannels?: TelegramChannelRef[];
  lastUpdateId?: number;
  lastSyncedAt?: number;
  autoEnrichArtwork: boolean;
}

export type MediaServerType = 'subsonic' | 'jellyfin';

export interface MediaServerConfig {
  type: MediaServerType;
  url: string;
  username: string;
  /** Stored locally in browser for Subsonic salted auth; for Jellyfin we store accessToken instead */
  password?: string;
  jellyfinToken?: string;
  jellyfinUserId?: string;
  /** Optional custom proxy endpoint (e.g. Supabase Edge Function URL on Lovable) */
  customProxyUrl?: string;
  serverName?: string;
  serverVersion?: string;
  connected: boolean;
  lastConnectedAt?: number;
}

export type NavSection =
  | 'home'
  | 'browse'
  | 'radio'
  | 'search'
  | 'library_hub'
  | 'recent'
  | 'artists'
  | 'albums'
  | 'songs'
  | 'favorites'
  | 'local'
  | 'telegram'
  | 'server'
  | 'playlist'
  | 'album_detail'
  | 'artist_detail';

export type RepeatMode = 'off' | 'all' | 'one';

export interface RadioStation {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  query: string;
  gradient: string;
  accent: string;
  artworkUrl?: string;
}
