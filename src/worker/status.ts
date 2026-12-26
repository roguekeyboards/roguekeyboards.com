import type { Env } from './env.ts';
import { json } from './router.ts';

export type RequestStatus = 'open' | 'closed';

const KEY = 'requests';

/** Whether requests are open. They are unless closing them was saved, even if KV is down. */
export async function requestsOpen(env: Env): Promise<boolean> {
	try {
		return (await env.REQUESTS_KV.get(KEY)) !== ('closed' satisfies RequestStatus);
	} catch {
		console.error('Reading the request status failed');
		return true;
	}
}

export function saveStatus(env: Env, status: RequestStatus): Promise<void> {
	return env.REQUESTS_KV.put(KEY, status);
}

/** `GET /api/status`: tells the services page whether to show the form. */
export async function handleStatus(_request: Request, env: Env): Promise<Response> {
	return json({ open: await requestsOpen(env) });
}
