export interface RecordedCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

type Reply = { status: number; body: unknown } | { networkError: true };
type Responder = (call: RecordedCall) => Reply;

/** A fetch stand-in for Google: records every request, answers from a per-URL responder or a queue. */
export function createFakeFetch() {
  const calls: RecordedCall[] = [];
  const queue: Reply[] = [];
  const routes: Array<{ match: (url: string) => boolean; respond: Responder }> = [];

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => (headers[k.toLowerCase()] = v));
    const call: RecordedCall = {
      url,
      method: init?.method ?? 'GET',
      headers,
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    };
    calls.push(call);

    const reply = queue.shift() ?? routes.find((r) => r.match(url))?.respond(call) ?? { status: 404, body: { error: 'no fake' } };
    if ('networkError' in reply) throw new TypeError('fetch failed');
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;

  return {
    fetchImpl,
    calls,
    /** One-off replies used before any route responder. */
    enqueue: (...replies: Reply[]) => queue.push(...replies),
    on: (fragment: string, respond: Responder) => routes.push({ match: (u) => u.includes(fragment), respond }),
  };
}

/** A Route Matrix responder that answers from a full distance table (meters). null = no route. */
export function matrixResponder(table: (number | null)[][]): Responder {
  return (call) => {
    const body = call.body as { origins: unknown[]; destinations: unknown[] };
    const out = [];
    for (let o = 0; o < body.origins.length; o++) {
      for (let d = 0; d < body.destinations.length; d++) {
        const meters = table[o]?.[d];
        if (meters == null) out.push({ originIndex: o, destinationIndex: d, status: {}, condition: 'ROUTE_NOT_FOUND' });
        else out.push({ originIndex: o, destinationIndex: d, status: {}, distanceMeters: meters, duration: `${Math.round(meters / 10)}s`, condition: 'ROUTE_EXISTS' });
      }
    }
    return { status: 200, body: out.reverse() }; // Google does not guarantee order
  };
}

export function routesResponder(): Responder {
  return (call) => {
    const body = call.body as { intermediates: unknown[] };
    const legs = Array.from({ length: body.intermediates.length + 1 }, (_, i) => ({ distanceMeters: 1000 * (i + 1), duration: `${100 * (i + 1)}s` }));
    return {
      status: 200,
      body: {
        routes: [
          {
            distanceMeters: legs.reduce((s, l) => s + l.distanceMeters, 0),
            duration: `${legs.reduce((s, l) => s + parseInt(l.duration), 0)}s`,
            polyline: { encodedPolyline: 'u{~vFvyys@fS]' },
            legs,
          },
        ],
      },
    };
  };
}
