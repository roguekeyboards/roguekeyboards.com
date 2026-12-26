import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from './index.ts';
import { json, route, type Routes } from './router.ts';

const routes: Routes<{ greeting: string }> = {
	'/api/hello': {
		GET: (_request, env) => json({ greeting: env.greeting }),
		POST: () => {
			throw new Error('secret-token');
		}
	}
};

const send = (path: string, method = 'GET') =>
	route(routes, new Request(`https://example.com${path}`, { method }), { greeting: 'hi' });

function expectApiHeaders(response: Response) {
	expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
	expect(response.headers.get('cache-control')).toBe('no-store');
	expect(response.headers.get('x-content-type-options')).toBe('nosniff');
	expect(response.headers.get('strict-transport-security')).toContain('max-age=31536000');
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('route', () => {
	it('runs the handler for the path and method', async () => {
		const response = await send('/api/hello?a=b');

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ greeting: 'hi' });
		expectApiHeaders(response);
	});

	it.each(['/api/nope', '/api/', '/api/hello/', '/constructor'])(
		'returns 404 for the unknown path %s',
		async (path) => {
			const response = await send(path);

			expect(response.status).toBe(404);
			expectApiHeaders(response);
		}
	);

	it('returns 405 with the allowed methods', async () => {
		const response = await send('/api/hello', 'DELETE');

		expect(response.status).toBe(405);
		expect(response.headers.get('allow')).toBe('GET, POST');
		expectApiHeaders(response);
	});

	it('returns 500 when a handler throws, without logging the error', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});

		const response = await send('/api/hello?key=secret-key', 'POST');

		expect(response.status).toBe(500);
		expect(await response.text()).not.toContain('secret');
		expect(log.mock.calls).toEqual([['Unhandled error in POST /api/hello']]);
		expectApiHeaders(response);
	});
});

describe('worker', () => {
	it('returns 404 for unknown API paths', async () => {
		const response = await worker.fetch(new Request('https://example.com/api/nope'), {
			TRELLO_LIST_ID: '',
			TRELLO_DO_NOT_STREAM_LABEL_ID: '',
			TRELLO_HAS_BATTERY_LABEL_ID: '',
			DISCORD_PUBLIC_KEY: '',
			REQUESTS_KV: { get: async () => null, put: async () => {} }
		});

		expect(response.status).toBe(404);
	});
});
