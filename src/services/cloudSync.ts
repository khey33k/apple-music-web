import type { ListeningStats, Playlist, TelegramBotConfig, Track } from '../types/music';
import { supabase } from './supabaseClient';

interface CloudTrackRow {
  user_id: string;
  track_id: string;
  title: string;
  artist: string;
  album: string;
  artwork_url: string;
  duration: number;
  source: string;
  audio_url: string;
  telegram_file_id: string | null;
  genre: string | null;
  release_year: string | null;
  track_number: number | null;
  explicit: boolean;
  added_at: number;
}

interface CloudPlaylistRow {
  user_id: string;
  playlist_id: string;
  name: string;
  description: string;
  track_ids: string[];
  gradient: string;
  cover_url: string | null;
  created_at: number;
}

interface CloudStateRow {
  user_id: string;
  favorite_ids: string[];
  listening_stats: ListeningStats | null;
  telegram_config: Partial<TelegramBotConfig> | null;
  updated_at?: string;
}

export interface CloudLibrarySnapshot {
  tracks: Track[];
  playlists: Playlist[];
  favoriteIds: string[];
  listeningStats: ListeningStats | null;
  telegramConfig: Partial<TelegramBotConfig> | null;
}

function trackToRow(userId: string, t: Track): CloudTrackRow {
  return {
    user_id: userId,
    track_id: t.id,
    title: t.title || 'Sans titre',
    artist: t.artist || 'Artiste inconnu',
    album: t.album || '',
    artwork_url: t.artworkUrl || '',
    duration: Math.round(t.duration || 0),
    source: t.source || 'telegram',
    audio_url: t.source === 'telegram' ? '' : t.audioUrl || '',
    telegram_file_id: t.telegramFileId || null,
    genre: t.genre || null,
    release_year: t.releaseYear || null,
    track_number: typeof t.trackNumber === 'number' ? t.trackNumber : null,
    explicit: Boolean(t.explicit),
    added_at: t.addedAt || Date.now(),
  };
}

function rowToTrack(r: CloudTrackRow): Track {
  return {
    id: r.track_id,
    title: r.title,
    artist: r.artist,
    album: r.album || '',
    artworkUrl: r.artwork_url || '',
    duration: r.duration || 0,
    source: (r.source as Track['source']) || 'telegram',
    audioUrl: r.audio_url || '',
    telegramFileId: r.telegram_file_id || undefined,
    genre: r.genre || undefined,
    releaseYear: r.release_year || undefined,
    trackNumber: r.track_number ?? undefined,
    explicit: Boolean(r.explicit),
    addedAt: Number(r.added_at) || Date.now(),
  };
}

function playlistToRow(userId: string, p: Playlist): CloudPlaylistRow {
  return {
    user_id: userId,
    playlist_id: p.id,
    name: p.name,
    description: p.description || '',
    track_ids: Array.isArray(p.trackIds) ? p.trackIds : [],
    gradient: p.gradient || '',
    cover_url: p.coverUrl || null,
    created_at: p.createdAt || Date.now(),
  };
}

function rowToPlaylist(r: CloudPlaylistRow): Playlist {
  return {
    id: r.playlist_id,
    name: r.name,
    description: r.description || '',
    trackIds: Array.isArray(r.track_ids) ? r.track_ids : [],
    gradient: r.gradient || '',
    coverUrl: r.cover_url || undefined,
    createdAt: Number(r.created_at) || Date.now(),
  };
}

export async function fetchCloudLibrary(userId: string): Promise<CloudLibrarySnapshot> {
  // Paginate user_tracks in batches of 1000 so libraries > 1000 songs load completely
  const allTrackRows: CloudTrackRow[] = [];
  const pageSize = 1000;
  for (let from = 0; from < 10000; from += pageSize) {
    const { data, error } = await supabase
      .from('user_tracks')
      .select('*')
      .eq('user_id', userId)
      .order('added_at', { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw new Error(error.message);
    const batch = (data || []) as CloudTrackRow[];
    allTrackRows.push(...batch);
    if (batch.length < pageSize) break;
  }

  const [{ data: playlistRows, error: plErr }, { data: stateRow, error: stateErr }] =
    await Promise.all([
      supabase
        .from('user_playlists')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase.from('user_library_state').select('*').eq('user_id', userId).maybeSingle(),
    ]);

  if (plErr) throw new Error(plErr.message);
  if (stateErr) throw new Error(stateErr.message);

  const state = stateRow as CloudStateRow | null;
  return {
    tracks: allTrackRows.map(rowToTrack),
    playlists: ((playlistRows || []) as CloudPlaylistRow[]).map(rowToPlaylist),
    favoriteIds: Array.isArray(state?.favorite_ids) ? state.favorite_ids : [],
    listeningStats: state?.listening_stats || null,
    telegramConfig: state?.telegram_config || null,
  };
}

export async function pushCloudTracks(userId: string, tracks: Track[]): Promise<void> {
  // Sync Telegram tracks (streamable from any device!)
  const syncable = tracks.filter((t) => t.source === 'telegram' && t.telegramFileId);
  const chunkSize = 150;
  for (let i = 0; i < syncable.length; i += chunkSize) {
    const chunk = syncable.slice(i, i + chunkSize).map((t) => trackToRow(userId, t));
    const { error } = await supabase
      .from('user_tracks')
      .upsert(chunk, { onConflict: 'user_id,track_id' });
    if (error) throw new Error(error.message);
  }
}

export async function deleteCloudTrack(userId: string, trackId: string): Promise<void> {
  const { error } = await supabase
    .from('user_tracks')
    .delete()
    .eq('user_id', userId)
    .eq('track_id', trackId);
  if (error) throw new Error(error.message);
}

export async function pushCloudPlaylists(userId: string, playlists: Playlist[]): Promise<void> {
  if (playlists.length > 0) {
    const rows = playlists.map((p) => playlistToRow(userId, p));
    const { error } = await supabase
      .from('user_playlists')
      .upsert(rows, { onConflict: 'user_id,playlist_id' });
    if (error) throw new Error(error.message);
  }
}

export async function deleteCloudPlaylist(userId: string, playlistId: string): Promise<void> {
  const { error } = await supabase
    .from('user_playlists')
    .delete()
    .eq('user_id', userId)
    .eq('playlist_id', playlistId);
  if (error) throw new Error(error.message);
}

export async function pushCloudLibraryState(
  userId: string,
  payload: {
    favoriteIds: string[];
    listeningStats: ListeningStats;
    telegramConfig: TelegramBotConfig;
  }
): Promise<void> {
  const { error } = await supabase.from('user_library_state').upsert(
    {
      user_id: userId,
      favorite_ids: payload.favoriteIds,
      listening_stats: payload.listeningStats,
      telegram_config: payload.telegramConfig,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) throw new Error(error.message);
}
