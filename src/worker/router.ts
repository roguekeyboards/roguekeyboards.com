export type Handler<Env> = (request: Request, env: Env) => Response | Promise<Response>;

/** Handlers by exact path, then by method. */
export type Routes<Env> = Record<string, Record<string, Handler<Env>>>;

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			...headers,
			// static/_headers doesn't apply to Worker responses.
			'Content-Type': 'application/json; charset=utf-8',
			'Cache-Control': 'no-store',
			'X-Content-Type-Options': 'nosniff',
			'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
		}
	});
}

export async function route<Env>(
	routes: Routes<Env>,
	request: Request,
	env: Env
): Promise<Response> {
	const { pathname } = new URL(request.url);
	const methods = Object.hasOwn(routes, pathname) ? routes[pathname] : undefined;
	if (!methods) return json({ error: 'not_found' }, 404);

	if (!Object.hasOwn(methods, request.method)) {
		return json({ error: 'method_not_allowed' }, 405, { Allow: Object.keys(methods).join(', ') });
	}

	try {
		return await methods[request.method](request, env);
	} catch {
		// The error isn't logged: its message could hold form contents or a URL with a key in it.
		console.error(`Unhandled error in ${request.method} ${pathname}`);
		return json({ error: 'internal_error' }, 500);
	}
}
