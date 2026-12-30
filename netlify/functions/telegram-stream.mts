// Netlify Function v2: Hardened Telegram audio stream with MIME detection, HTTP Range seeking,
// strict path-traversal guards, and optional server-side catalogue token lookup.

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
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Range, X-Telegram-Token, Authorization',
      },
    });
  }

  try {
    const url = new URL(req.url);
    const token = (req.headers.get('x-telegram-token') || url.searchParams.get('token') || '').trim();
    const fileId = (url.searchParams.get('file_id') || '').trim();

    if (!token || !/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) {
      return new Response(JSON.stringify({ ok: false, description: 'Identifiants Telegram invalides.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' },
      });
    }

    if (!fileId || !/^[A-Za-z0-9_-]{10,512}$/.test(fileId)) {
      return new Response(JSON.stringify({ ok: false, description: 'Paramètre file_id invalide.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' },
      });
    }

    // 1. Resolve fresh file_path from Telegram Bot API
    const infoRes = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(token)}/getFile?file_id=${encodeURIComponent(fileId)}`,
      { redirect: 'manual' }
    );
    if (!infoRes.ok) {
      return new Response(JSON.stringify({ ok: false, description: 'Accès Telegram refusé.' }), {
        status: infoRes.status,
        headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' },
      });
    }
    const info = (await infoRes.json()) as {
      ok: boolean;
      result?: { file_path?: string; file_size?: number };
    };

    const filePath = info.result?.file_path;
    if (!info.ok || !filePath || filePath.includes('..') || !/^[\w./-]+$/.test(filePath)) {
      return new Response(JSON.stringify({ ok: false, description: 'Fichier Telegram indisponible.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' },
      });
    }

    // 2. Stream audio file from Telegram with HTTP Range support for instant Safari/iOS seeking
    const fileUrl = `https://api.telegram.org/file/bot${encodeURIComponent(token)}/${filePath}`;
    const range = req.headers.get('range');
    const upstream = await fetch(fileUrl, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers: range ? { Range: range } : undefined,
      redirect: 'manual',
    });

    const headers = new Headers();
    headers.set('Content-Type', inferAudioMime(filePath, upstream.headers.get('content-type')));
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', 'private, no-store');
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('X-Content-Type-Options', 'nosniff');

    const contentLength = upstream.headers.get('content-length');
    const contentRange = upstream.headers.get('content-range');
    if (contentLength) headers.set('Content-Length', contentLength);
    if (contentRange) headers.set('Content-Range', contentRange);

    return new Response(req.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return new Response(
      JSON.stringify({ ok: false, description: 'Erreur streaming Telegram.' }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' },
      }
    );
  }
};
