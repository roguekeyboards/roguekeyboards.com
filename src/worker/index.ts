import { route, type Routes } from './router.ts';

type Env = Record<string, never>;

const routes: Routes<Env> = {};

export default {
	fetch: (request: Request, env: Env) => route(routes, request, env)
};
