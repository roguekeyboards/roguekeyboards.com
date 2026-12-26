import type { Env } from './env.ts';
import { handleDiscord } from './discord.ts';
import { handleRequest } from './request.ts';
import { route, type Routes } from './router.ts';
import { handleStatus } from './status.ts';

const routes: Routes<Env> = {
	'/api/request': { POST: handleRequest },
	'/api/status': { GET: handleStatus },
	'/api/discord': { POST: handleDiscord }
};

export default {
	fetch: (request: Request, env: Env) => route(routes, request, env)
};
