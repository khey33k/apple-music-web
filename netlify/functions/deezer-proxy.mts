// Netlify Function v2: Hardened CORS-safe proxy for Deezer public catalog search
export default async (req: Request): Promise<Response> => {
  try {
    const url = new URL(req.url);
    const subpath = url.pathname
      .replace(/^\/\.netlify\/functions\/deezer-proxy/, '')
      .replace(/^\/api\/deezer/, '') || '/search';

    if (
      !/^\/(search|track|album|artist)(\/[A-Za-z0-9_-]+)*$/.test(subpath) ||
      url.search.length > 512
    ) {
      return new Response(JSON.stringify({ data: [], error: 'Route invalide' }), {
        status: 404,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const target = `https://api.deezer.com${subpath}${url.search}`;
    const upstream = await fetch(target, { redirect: 'manual' });
    if (upstream.status >= 300 && upstream.status < 400) {
      return new Response(JSON.stringify({ data: [], error: 'Redirection refusée' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      },
    });
  } catch {
    return new Response(JSON.stringify({ data: [], error: 'Service temporairement indisponible' }), {
      status: 502,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
};
