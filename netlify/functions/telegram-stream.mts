// Netlify Function v2: Streams Telegram audio with proper audio MIME type & HTTP Range seeking
// Fixes Safari macOS/iOS refusing Telegram's default "application/octet-stream" Content-Type.

function inferAudioMime(filePath: string, upstreamType?: string | null): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.m4a') || lower.endsWith('.mp4') || lower.endsWith('.aac')) return 'audio/mp4';
  if (lower.endsWith('.flac')) return 'audio/flac';
  if (lower.endsWith('.ogg') || lower.endsWith('.oga') || lower.endsWith('.opus')) return 'audio/ogg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (upstreamType && upstreamType.startsWith('audio/')) return upstreamType;
  return 'audio/mpeg';
}

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Range, X-Telegram-Token',
      },
    });
  }

  try {
    const url = new URL(req.url);
    const token = (req.headers.get('x-telegram-token') || url.searchParams.get('token') || '').trim();
    const fileId = (url.searchParams.get('file_id') || '').trim();

    if (!token || !/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) {
      return new Response(JSON.stringify({ ok: false, description: 'Token Telegram invalide ou manquant.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!fileId) {
      return new Response(JSON.stringify({ ok: false, description: 'Paramètre file_id manquant.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 1. Resolve fresh file_path from Telegram Bot API
    const infoRes = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(token)}/getFile?file_id=${encodeURIComponent(fileId)}`
    );
    const info = (await infoRes.json()) as {
      ok: boolean;
      result?: { file_path?: string; file_size?: number };
      description?: string;
    };

    if (!info.ok || !info.result?.file_path) {
      return new Response(JSON.stringify(info), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 2. Stream audio file from Telegram with HTTP Range support for instant Safari/iOS seeking
    const fileUrl = `https://api.telegram.org/file/bot${encodeURIComponent(token)}/${info.result.file_path}`;
    const range = req.headers.get('range');
    const upstream = await fetch(fileUrl, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers: range ? { Range: range } : undefined,
    });

    const headers = new Headers();
    headers.set('Content-Type', inferAudioMime(info.result.file_path, upstream.headers.get('content-type')));
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Cache-Control', 'private, max-age=1800');

    const contentLength = upstream.headers.get('content-length');
    const contentRange = upstream.headers.get('content-range');
    if (contentLength) headers.set('Content-Length', contentLength);
    if (contentRange) headers.set('Content-Range', contentRange);

    return new Response(req.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        description: err instanceof Error ? err.message : 'Erreur streaming Telegram',
      }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
