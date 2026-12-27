// Optional Supabase / Lovable Cloud Edge Function proxy for self-hosted Navidrome / Jellyfin servers
// Deploy with: supabase functions deploy media-proxy --no-verify-jwt
// Then paste https://<project-ref>.supabase.co/functions/v1/media-proxy in "Serveur Musical > Options Lovable"

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Range, X-Media-Auth, X-Media-Token, Authorization',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, Content-Type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const reqUrl = new URL(req.url);
    const target = reqUrl.searchParams.get('target');
    if (!target || !/^https?:\/\//i.test(target)) {
      return new Response(
        JSON.stringify({ error: 'Paramètre target invalide (http:// ou https:// requis).' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    const forwardHeaders = new Headers();
    const authHeader = req.headers.get('x-media-auth');
    if (authHeader) {
      forwardHeaders.set('X-Emby-Authorization', authHeader);
      forwardHeaders.set('Authorization', authHeader);
    }
    const tokenHeader = req.headers.get('x-media-token');
    if (tokenHeader) {
      forwardHeaders.set('X-Emby-Token', tokenHeader);
    }
    const contentType = req.headers.get('content-type');
    if (contentType) forwardHeaders.set('Content-Type', contentType);
    const range = req.headers.get('range');
    if (range) forwardHeaders.set('Range', range);

    const upstream = await fetch(target, {
      method: req.method,
      headers: forwardHeaders,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer(),
    });

    const outHeaders = new Headers(CORS_HEADERS);
    for (const key of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control']) {
      const val = upstream.headers.get(key);
      if (val) outHeaders.set(key, val);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Erreur proxy serveur' }),
      { status: 502, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }
});
