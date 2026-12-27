// Netlify Function v2: CORS-safe streaming proxy for Navidrome / Subsonic / Jellyfin servers
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Range, X-Media-Auth, X-Media-Token, Authorization',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, Content-Type',
};

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const target = url.searchParams.get('target');
    if (!target || !/^https?:\/\//i.test(target)) {
      return new Response(JSON.stringify({ error: 'URL cible invalide.' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const forwardHeaders = new Headers();
    const authHeader = req.headers.get('x-media-auth');
    if (authHeader) {
      forwardHeaders.set('X-Emby-Authorization', authHeader);
      forwardHeaders.set('Authorization', authHeader);
    }
    const tokenHeader = req.headers.get('x-media-token');
    if (tokenHeader) forwardHeaders.set('X-Emby-Token', tokenHeader);
    const ct = req.headers.get('content-type');
    if (ct) forwardHeaders.set('Content-Type', ct);
    const range = req.headers.get('range');
    if (range) forwardHeaders.set('Range', range);

    const upstream = await fetch(target, {
      method: req.method,
      headers: forwardHeaders,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer(),
    });

    const outHeaders = new Headers(CORS_HEADERS);
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control']) {
      const val = upstream.headers.get(h);
      if (val) outHeaders.set(h, val);
    }

    return new Response(req.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Erreur proxy serveur' }),
      { status: 502, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }
};
