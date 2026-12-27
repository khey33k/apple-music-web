// Netlify Function v2: CORS-safe proxy for Deezer public catalog search
export default async (req: Request): Promise<Response> => {
  try {
    const url = new URL(req.url);
    const subpath = url.pathname
      .replace(/^\/\.netlify\/functions\/deezer-proxy/, '')
      .replace(/^\/api\/deezer/, '');
    const target = `https://api.deezer.com${subpath || '/search'}${url.search}`;

    const upstream = await fetch(target);
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ data: [], error: String(err) }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
