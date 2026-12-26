import type { Env } from './env.ts';
import { json } from './router.ts';
import { createCard, UnknownOutcome } from './trello.ts';
import { validate } from '../lib/validate.ts';

const BODY_LIMIT = 20 * 1024;
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** The body as text, or undefined once it passes the limit. Content-Length can't be relied on. */
async function readBody(request: Request): Promise<string | undefined> {
	const decoder = new TextDecoder();
	let size = 0;
	let body = '';
	const reader = request.body?.getReader();
	while (reader) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > BODY_LIMIT) {
			await reader.cancel();
			return undefined;
		}
		body += decoder.decode(value, { stream: true });
	}
	return body + decoder.decode();
}

function parseObject(body: string): Record<string, unknown> | undefined {
	try {
		const value: unknown = JSON.parse(body);
		if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
			return value as Record<string, unknown>;
		}
	} catch {
		// Not JSON.
	}
}

// The visitor's token was bad. Any other code means the check itself is broken, such as a wrong secret.
const BAD_TOKEN = ['missing-input-response', 'invalid-input-response', 'timeout-or-duplicate'];

/** Throws if the check couldn't be made. */
async function passesTurnstile(secret: string, token: string, ip: string | null): Promise<boolean> {
	const response = await fetch(SITEVERIFY, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ secret, response: token, ...(ip && { remoteip: ip }) }),
		signal: AbortSignal.timeout(10_000)
	});
	const result = (await response.json()) as { success?: boolean; 'error-codes'?: string[] };
	if (result.success === true) return true;

	const codes = result['error-codes'] ?? [];
	if (codes.length > 0 && codes.every((code) => BAD_TOKEN.includes(code))) return false;
	console.error(`Turnstile returned ${response.status}: ${codes.join(', ')}`);
	throw new Error('Turnstile check failed');
}

/** `POST /api/request`: turns a build request into a Trello card and replies with its job number. */
export async function handleRequest(request: Request, env: Env): Promise<Response> {
	const { TURNSTILE_SECRET, TRELLO_KEY, TRELLO_TOKEN } = env;
	if (!TURNSTILE_SECRET || !TRELLO_KEY || !TRELLO_TOKEN) {
		console.error('A secret for /api/request is missing');
		return json({ error: 'unavailable' }, 503);
	}

	if (!/^application\/json\s*(;|$)/i.test(request.headers.get('Content-Type') ?? '')) {
		return json({ error: 'not_json' }, 415);
	}
	const body = await readBody(request);
	if (body === undefined) return json({ error: 'too_large' }, 413);
	const input = parseObject(body);
	if (!input) return json({ error: 'not_json' }, 400);

	// Before Turnstile, because checking a token uses it up and they'll need it to try again.
	const validated = validate(input);
	if (!validated.ok) return json({ error: 'invalid_fields', fields: validated.fields }, 400);

	const token = input.turnstileToken;
	if (typeof token !== 'string' || !token) return json({ error: 'turnstile_failed' }, 403);
	try {
		if (
			!(await passesTurnstile(TURNSTILE_SECRET, token, request.headers.get('CF-Connecting-IP')))
		) {
			return json({ error: 'turnstile_failed' }, 403);
		}
	} catch {
		console.error('The Turnstile check could not be made');
		return json({ error: 'unavailable' }, 503);
	}

	try {
		const { jobNumber } = await createCard(
			{
				key: TRELLO_KEY,
				token: TRELLO_TOKEN,
				listId: env.TRELLO_LIST_ID,
				doNotStreamLabelId: env.TRELLO_DO_NOT_STREAM_LABEL_ID,
				hasBatteryLabelId: env.TRELLO_HAS_BATTERY_LABEL_ID
			},
			validated.request
		);
		return json({ jobNumber }, 201);
	} catch (error) {
		if (error instanceof UnknownOutcome) {
			// Its own error, so the form can say not to send it again.
			console.error('Trello gave no clear answer, so a card may exist');
			return json({ error: 'card_unknown' }, 502);
		}
		// Only createCard's own message, which is a status code, is safe to log.
		const status = error instanceof Error && /^Trello returned \d+$/.test(error.message);
		console.error(`Creating a card failed${status ? `: ${error.message}` : ''}`);
		return json({ error: 'card_failed' }, 502);
	}
}
