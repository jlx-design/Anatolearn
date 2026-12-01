// One Edge Function serves several Base44-style backend functions:
// POST /functions/v1/<group>/<functionName>
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

type Handler = (req: Request) => Promise<Response> | Response;

export function serveRoutes(routes: Record<string, Handler>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    const name = new URL(req.url).pathname.split('/').filter(Boolean).pop() || '';
    const handler = routes[name];
    let res: Response;
    if (!handler) {
      res = Response.json({ error: `Unknown function ${name}` }, { status: 404 });
    } else {
      try {
        res = await handler(req);
      } catch (error) {
        res = Response.json({ error: (error as Error).message }, { status: 500 });
      }
    }
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
    return new Response(res.body, { status: res.status, headers });
  });
}
