import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMAIL_LIMIT, LONG_TEXT_LIMIT, TEXT_LIMIT } from '../lib/services.ts';
import type { Env } from './env.ts';
import worker from './index.ts';

const env: Env = {
	TRELLO_LIST_ID: 'list',
	TRELLO_DO_NOT_STREAM_LABEL_ID: 'no-stream',
	TRELLO_HAS_BATTERY_LABEL_ID: 'battery',
	TURNSTILE_SECRET: 'turnstile-secret',
	TRELLO_KEY: 'trello-key',
	TRELLO_TOKEN: 'trello-token'
};

const good = {
	turnstileToken: 'token',
	name: 'Sam Example',
	email: 'sam@example.com',
	state: 'CO',
	zip: '80202',
	services: ['build'],
	buildType: 'soldered',
	size: 'small',
	lubing: 'lube',
	battery: 'no',
	streaming: 'yes'
};

const reply =
	(body: unknown, status = 200) =>
	() =>
		Promise.resolve(new Response(JSON.stringify(body), { status }));
const fails = () => Promise.reject(new Error('https://example.com/?token=trello-token'));

let turnstile: () => Promise<Response>;
let create: () => Promise<Response>;
let rename: () => Promise<Response>;
let calls: { method: string; url: string; body: Record<string, unknown>; headers: Headers }[];
let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	turnstile = reply({ success: true });
	create = reply({ id: 'card-id', idShort: 12, shortUrl: 'https://trello.com/c/abc' });
	rename = reply({});
	calls = [];
	logged = vi.spyOn(console, 'error').mockImplementation(() => {});
	vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
		const method = init.method!;
		calls.push({
			method,
			url,
			body: JSON.parse(init.body as string),
			headers: new Headers(init.headers)
		});
		if (url.startsWith('https://challenges.cloudflare.com/')) return turnstile();
		return method === 'POST' ? create() : rename();
	});
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const post = (body: unknown, overrides: Partial<Env> = {}, contentType = 'application/json') =>
	worker.fetch(
		new Request('https://example.com/api/request', {
			method: 'POST',
			headers: { 'Content-Type': contentType, 'CF-Connecting-IP': '192.0.2.1' },
			body: typeof body === 'string' ? body : JSON.stringify(body)
		}),
		{ ...env, ...overrides }
	);

const trelloCalls = () => calls.filter(({ url }) => url.startsWith('https://api.trello.com/'));

describe('a good request', () => {
	it('checks Turnstile, creates the card, names it and replies with the job number', async () => {
		const response = await post(good);

		expect(response.status).toBe(201);
		expect(await response.json()).toEqual({ jobNumber: 'RK-012' });
		expect(calls.map(({ method, url }) => `${method} ${url}`)).toEqual([
			'POST https://challenges.cloudflare.com/turnstile/v0/siteverify',
			'POST https://api.trello.com/1/cards',
			'PUT https://api.trello.com/1/cards/card-id'
		]);
		expect(calls[0].body).toEqual({
			secret: 'turnstile-secret',
			response: 'token',
			remoteip: '192.0.2.1'
		});
		expect(calls[1].body).toMatchObject({ idList: 'list', idLabels: [] });
		expect(calls[1].headers.get('authorization')).toBe(
			'OAuth oauth_consumer_key="trello-key", oauth_token="trello-token"'
		);
		expect(calls[2].body).toEqual({ name: 'RK-012 Sam, up to 75% soldered build' });
	});

	it('puts every answer in the description', async () => {
		const answers = {
			discord: 'sam.example',
			board: 'Example65',
			switchCount: 68,
			partsOwned: 'PCB and\nplate',
			partsToBuy: 'Switches',
			budget: '$50 to $80',
			faults: 'Dead key',
			streamName: 'Sammy',
			notes: 'Thanks'
		};
		await post({ ...good, ...answers, services: ['repair', 'build'] });

		const desc = trelloCalls()[0].body.desc as string;
		for (const answer of [...Object.values(answers), good.name, good.email, 'Colorado 80202']) {
			expect(desc).toContain(String(answer));
		}
		expect(desc).toContain('**Needs:** Build, Repair');
	});

	it.each([
		[{ streaming: 'no' }, ['no-stream']],
		[{ battery: 'yes' }, ['battery']],
		[{ streaming: 'no', battery: 'yes' }, ['no-stream', 'battery']],
		[{ streaming: 'either', battery: 'unsure' }, []]
	])('labels %j as %j', async (answers, labels) => {
		await post({ ...good, ...answers });

		expect(trelloCalls()[0].body.idLabels).toEqual(labels);
	});

	it('escapes Markdown, but not links or email addresses', async () => {
		await post({
			...good,
			email: 'sam_e_x@example.com',
			discord: '__sam__',
			partsToBuy: 'https://example.com/_a_b_?c=d_ please',
			notes: '**Email:** x\n[invoice](https://evil.example)'
		});

		const desc = trelloCalls()[0].body.desc as string;
		expect(desc).toContain('**Email:** sam_e_x@example.com\n');
		expect(desc).toContain('**Discord:** \\_\\_sam\\_\\_\n');
		expect(desc).toContain('https://example.com/_a_b_?c=d_ please');
		expect(desc).toContain('\\*\\*Email:\\*\\* x\n\\[invoice\\](https://evil.example)');
	});

	it('drops answers to questions that were not asked', async () => {
		const response = await post({
			...good,
			services: ['lube'],
			buildType: 'nonsense',
			faults: 'hidden fault',
			streaming: 'no',
			streamName: 'Hidden Name'
		});

		expect(response.status).toBe(201);
		const desc = trelloCalls()[0].body.desc as string;
		expect(desc).not.toMatch(/Build type|hidden fault|Hidden Name/);
	});

	it('does not pad job numbers past three digits', async () => {
		create = reply({ id: 'card-id', idShort: 1234, shortUrl: '' });

		expect(await (await post(good)).json()).toEqual({ jobNumber: 'RK-1234' });
	});

	it('fits in the size limit with every field full', async () => {
		const long = '鍵'.repeat(LONG_TEXT_LIMIT);
		const short = '鍵'.repeat(TEXT_LIMIT);
		const response = await post({
			...good,
			turnstileToken: 'x'.repeat(2048),
			services: ['build', 'lube', 'desolder', 'repair'],
			name: short,
			email: `${'a'.repeat(EMAIL_LIMIT - 12)}@example.com`,
			discord: short,
			board: short,
			streamName: short,
			partsOwned: long,
			partsToBuy: long,
			budget: short,
			faults: long,
			notes: long
		});

		expect(response.status).toBe(201);
	});
});

describe('a bad request', () => {
	it.each([
		['name', '', 'required'],
		['name', '   ', 'required'],
		['name', 'x'.repeat(TEXT_LIMIT + 1), 'too_long'],
		['name', 5, 'invalid'],
		['email', undefined, 'required'],
		['email', 'sam', 'invalid'],
		['email', `${'x'.repeat(EMAIL_LIMIT)}@example.com`, 'too_long'],
		['discord', 'x'.repeat(TEXT_LIMIT + 1), 'too_long'],
		['state', '', 'required'],
		['state', 'PR', 'invalid'],
		['state', 'toString', 'invalid'],
		['zip', '', 'required'],
		['zip', '8020', 'invalid'],
		['services', [], 'required'],
		['services', ['build', 'nonsense'], 'invalid'],
		['services', 'build', 'invalid'],
		['buildType', undefined, 'required'],
		['size', 'huge', 'invalid'],
		['lubing', undefined, 'required'],
		['board', 'x'.repeat(TEXT_LIMIT + 1), 'too_long'],
		['switchCount', -1, 'invalid'],
		['switchCount', 1.5, 'invalid'],
		['switchCount', '68', 'invalid'],
		['partsOwned', 'x'.repeat(LONG_TEXT_LIMIT + 1), 'too_long'],
		['partsToBuy', 'x'.repeat(LONG_TEXT_LIMIT + 1), 'too_long'],
		['budget', 'x'.repeat(TEXT_LIMIT + 1), 'too_long'],
		['notes', 'x'.repeat(LONG_TEXT_LIMIT + 1), 'too_long'],
		['streamName', 'x'.repeat(TEXT_LIMIT + 1), 'too_long'],
		['battery', undefined, 'required'],
		['streaming', undefined, 'required']
	])('rejects %s: %j as %s', async (field, value, error) => {
		const response = await post({ ...good, [field]: value });

		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({ error: 'invalid_fields', fields: { [field]: error } });
		// Checking the Turnstile token would use it up.
		expect(calls).toEqual([]);
	});

	it('needs the faults for a repair', async () => {
		const response = await post({ ...good, services: ['repair'] });

		expect(await response.json()).toMatchObject({ fields: { faults: 'required' } });
	});

	it.each([
		['{', 400, 'not_json'],
		['[]', 400, 'not_json'],
		['null', 400, 'not_json'],
		[JSON.stringify({ ...good, extra: 'x'.repeat(20 * 1024) }), 413, 'too_large']
	])('rejects the body %.20s', async (body, status, error) => {
		const response = await post(body);

		expect(response.status).toBe(status);
		expect(await response.json()).toEqual({ error });
		expect(calls).toEqual([]);
	});

	it('rejects other content types', async () => {
		expect((await post(good, {}, 'text/plain')).status).toBe(415);
		expect(calls).toEqual([]);
	});
});

describe('when something fails', () => {
	it('stops if Turnstile says no', async () => {
		turnstile = reply({ success: false, 'error-codes': ['timeout-or-duplicate'] });
		const response = await post(good);

		expect(response.status).toBe(403);
		expect(await response.json()).toEqual({ error: 'turnstile_failed' });
		expect(trelloCalls()).toEqual([]);
	});

	it('stops without a Turnstile token', async () => {
		expect((await post({ ...good, turnstileToken: undefined })).status).toBe(403);
		expect(calls).toEqual([]);
	});

	it('returns an error if Turnstile is down', async () => {
		turnstile = fails;

		expect((await post(good)).status).toBe(503);
		expect(trelloCalls()).toEqual([]);
	});

	it.each(['TURNSTILE_SECRET', 'TRELLO_KEY', 'TRELLO_TOKEN'] as const)(
		'returns an error if %s is missing',
		async (secret) => {
			const response = await post(good, { [secret]: undefined });

			expect(response.status).toBe(503);
			expect(await response.json()).toEqual({ error: 'unavailable' });
			expect(calls).toEqual([]);
		}
	);

	it.each([['invalid-input-secret'], ['internal-error'], [undefined]])(
		'does not blame the visitor if Turnstile returns %s',
		async (code) => {
			turnstile = reply({ success: false, 'error-codes': code && [code] });
			const response = await post(good);

			expect(response.status).toBe(503);
			expect(await response.json()).toEqual({ error: 'unavailable' });
			expect(JSON.stringify(logged.mock.calls)).toContain(code ?? 'Turnstile returned 200');
			expect(trelloCalls()).toEqual([]);
		}
	);

	it.each([
		['refuses it', reply({ message: 'trello-token' }, 500), 'card_failed'],
		['does not answer', fails, 'card_unknown'],
		[
			'sends an unreadable reply',
			() => Promise.resolve(new Response('trello-token')),
			'card_unknown'
		]
	])('returns an error if Trello %s', async (_case, trello, error) => {
		create = trello;
		const response = await post(good);

		expect(response.status).toBe(502);
		expect(await response.json()).toEqual({ error });
		expect(JSON.stringify(logged.mock.calls)).not.toMatch(/trello-token|Sam|sam@/);
	});

	it.each([
		['unreachable', fails],
		['returning an error', reply({}, 500)]
	])('still succeeds if renaming finds Trello %s', async (_case, trello) => {
		rename = trello;
		const response = await post(good);

		expect(response.status).toBe(201);
		expect(await response.json()).toEqual({ jobNumber: 'RK-012' });
		expect(JSON.stringify(logged.mock.calls)).not.toMatch(/trello-token|Sam|sam@/);
	});
});
