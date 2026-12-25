import type { Env } from './env.ts';
import { handleRequest } from './request.ts';
import { route, type Routes } from './router.ts';

const routes: Routes<Env> = {
	'/api/request': { POST: handleRequest }
};

export default {
	fetch: (request: Request, env: Env) => route(routes, request, env)
};
