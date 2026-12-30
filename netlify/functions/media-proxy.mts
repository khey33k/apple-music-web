// Netlify Function v2: Hardened CORS-safe streaming proxy for Navidrome / Subsonic / Jellyfin servers
// Enforces Supabase JWT auth, strict HTTPS public-host SSRF protection, and no redirects.

const SUPABASE_URL = 'https://eturcwpzerkjzqatorpm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_rFLee4x7J6XciEoPYIxJWA_-PJSdx3I';

function isSafeMediaTarget(target: string): boolean {
  try {
    const u = new URL(target);
    const h = u.hostname.toLowerCase();
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      (!u.port || u.port === '443') &&
      h.includes('.') &&
      !/^\d/.test(h) &&
      !h.includes(':') &&
      !['localhost', 'metadata.google.internal'].includes(h) &&
      !/\.(local|internal|localhost|test)$/.test(h)
    );
  } catch {
    return false;
  }
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allowed =
    origin === 'https://rd-music.netlify.app' ||
    origin === 'https://rd-music.lovable.app' ||
    /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
  return {
    ...(allowed ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Methods': 'GET, POST, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Range, X-Media-Auth, X-Media-Token, Authorization',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, Content-Type',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
}

export default async (req: Request): Promise<Response> => {
  const cors = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  try {
    // Require authenticated Supabase session to prevent anonymous open-proxy abuse
    const authHeader = req.headers.get('authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer || bearer.split('.').length !== 3) {
      return new Response(JSON.stringify({ error: 'Connexion requise pour utiliser ce relais.' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${bearer}` },
    });
    if (!userRes.ok) {
      return new Response(JSON.stringify({ error: 'Session expirée ou invalide.' }), {
        status: 401,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const url = new URL(req.url);
    const target = url.searchParams.get('target') || '';
    if (!isSafeMediaTarget(target)) {
      return new Response(JSON.stringify({ error: 'Utilisez un serveur public HTTPS.' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const forwardHeaders = new Headers();
    const mediaAuth = req.headers.get('x-media-auth');
    if (mediaAuth) {
      forwardHeaders.set('X-Emby-Authorization', mediaAuth);
      forwardHeaders.set('Authorization', mediaAuth);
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
      redirect: 'manual',
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer(),
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      return new Response(JSON.stringify({ error: 'Redirection du serveur refusée.' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const outHeaders = new Headers(cors);
    outHeaders.set('Cache-Control', 'private, no-store');
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
      const val = upstream.headers.get(h);
      if (val) outHeaders.set(h, val);
    }

    return new Response(req.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Erreur de connexion au serveur musical.' }), {
      status: 502,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  }
};
