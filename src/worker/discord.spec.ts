import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from './env.ts';
import worker from './index.ts';

const OWNER = '100';
const { publicKey, privateKey } = (await crypto.subtle.generateKey('Ed25519', true, [
	'sign',
	'verify'
])) as CryptoKeyPair;
const toHex = (bytes: ArrayBuffer) =>
	Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');

let saved: string | null;
let env: Env;

beforeEach(async () => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
	saved = null;
	env = {
		TRELLO_LIST_ID: '',
		TRELLO_DO_NOT_STREAM_LABEL_ID: '',
		TRELLO_HAS_BATTERY_LABEL_ID: '',
		DISCORD_PUBLIC_KEY: toHex(await crypto.subtle.exportKey('raw', publicKey)),
		DISCORD_OWNER_ID: OWNER,
		REQUESTS_KV: {
			get: async () => saved,
			put: async (_key, value) => {
				saved = value;
			}
		}
	};
});

async function send(interaction: unknown, headers: Record<string, string> = {}) {
	const body = JSON.stringify(interaction);
	const timestamp = '1798260000';
	const signature = await crypto.subtle.sign(
		'Ed25519',
		privateKey,
		new TextEncoder().encode(timestamp + body)
	);
	return worker.fetch(
		new Request('https://example.com/api/discord', {
			method: 'POST',
			headers: {
				'X-Signature-Ed25519': toHex(signature),
				'X-Signature-Timestamp': timestamp,
				...headers
			},
			body
		}),
		env
	);
}

const tap = (button: string, user = OWNER) =>
	send({ type: 3, data: { custom_id: button }, member: { user: { id: user } } });

const status = async () =>
	(await worker.fetch(new Request('https://example.com/api/status'), env)).json();

describe('the open/close button', () => {
	it('closes requests, then opens them again', async () => {
		expect(await status()).toEqual({ open: true });

		const closed = await (await tap('requests:closed')).json();
		expect(closed).toMatchObject({
			type: 7,
			data: {
				content: '**Requests are closed**',
				components: [{ components: [{ label: 'Open requests', custom_id: 'requests:open' }] }]
			}
		});
		expect(await status()).toEqual({ open: false });

		const opened = await (await tap('requests:open')).json();
		expect(opened).toMatchObject({
			type: 7,
			data: {
				content: '**Requests are open**',
				components: [{ components: [{ label: 'Close requests', custom_id: 'requests:closed' }] }]
			}
		});
		expect(await status()).toEqual({ open: true });
	});

	it('stays closed after a double tap', async () => {
		await tap('requests:closed');
		await tap('requests:closed');

		expect(await status()).toEqual({ open: false });
	});

	it.each([
		['someone else', '200', OWNER],
		['anyone while the owner is not set', OWNER, undefined]
	])('privately refuses %s', async (_case, user, owner) => {
		env.DISCORD_OWNER_ID = owner;
		const response = await tap('requests:closed', user);

		expect(await response.json()).toEqual({
			type: 4,
			data: { content: "Sorry, you can't use this button.", flags: 64 }
		});
		expect(saved).toBeNull();
	});

	it('leaves the message alone and says so when saving fails', async () => {
		env.REQUESTS_KV.put = () => Promise.reject(new Error());

		expect(await (await tap('requests:closed')).json()).toMatchObject({
			type: 4,
			data: { content: expect.stringContaining("didn't save"), flags: 64 }
		});
	});

	it("answers Discord's ping", async () => {
		const response = await send({ type: 1 });

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ type: 1 });
	});

	it.each([
		['wrong', { 'X-Signature-Ed25519': '00'.repeat(64) }],
		['malformed', { 'X-Signature-Ed25519': 'nonsense' }],
		['for another time', { 'X-Signature-Timestamp': '1' }]
	])('returns 401 for a signature that is %s', async (_case, headers) => {
		const response = await send(
			{ type: 3, data: { custom_id: 'requests:closed' }, member: { user: { id: OWNER } } },
			headers
		);

		expect(response.status).toBe(401);
		expect(saved).toBeNull();
	});
});

describe('GET /api/status', () => {
	it('says open if KV is down', async () => {
		env.REQUESTS_KV.get = () => Promise.reject(new Error());

		expect(await status()).toEqual({ open: true });
	});
});
