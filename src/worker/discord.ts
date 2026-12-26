import { readBody } from './body.ts';
import type { Env } from './env.ts';
import { json } from './router.ts';
import { saveStatus } from './status.ts';
import { statusFromButton, switchMessage } from './switch.ts';

const BODY_LIMIT = 64 * 1024;

// https://discord.com/developers/docs/interactions/receiving-and-responding
const PING = 1;
const BUTTON_TAP = 3;
const PONG = 1;
const NEW_MESSAGE = 4;
const UPDATE_MESSAGE = 7;
const ONLY_THEY_SEE_IT = 64;

interface Interaction {
	type: number;
	data?: { custom_id?: string };
	/** Set when the tap is in a server. */
	member?: { user?: { id?: string } };
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | undefined {
	if (!/^([0-9a-f]{2})+$/i.test(hex)) return undefined;
	return Uint8Array.from(hex.match(/../g)!, (byte) => parseInt(byte, 16));
}

async function signedByDiscord(request: Request, body: string, publicKey: string) {
	const signature = fromHex(request.headers.get('X-Signature-Ed25519') ?? '');
	const timestamp = request.headers.get('X-Signature-Timestamp');
	const key = fromHex(publicKey);
	if (!signature || !timestamp || !key) return false;
	try {
		return await crypto.subtle.verify(
			'Ed25519',
			await crypto.subtle.importKey('raw', key, 'Ed25519', false, ['verify']),
			signature,
			new TextEncoder().encode(timestamp + body)
		);
	} catch {
		return false;
	}
}

const tellThem = (content: string) =>
	json({ type: NEW_MESSAGE, data: { content, flags: ONLY_THEY_SEE_IT } });

/** `POST /api/discord`: opens and closes requests when the owner taps the button in Discord. */
export async function handleDiscord(request: Request, env: Env): Promise<Response> {
	const body = await readBody(request, BODY_LIMIT);
	if (body === undefined) return json({ error: 'too_large' }, 413);
	if (!(await signedByDiscord(request, body, env.DISCORD_PUBLIC_KEY))) {
		return json({ error: 'bad_signature' }, 401);
	}

	const interaction = JSON.parse(body) as Interaction;
	if (interaction.type === PING) return json({ type: PONG });

	const status = statusFromButton(interaction.data?.custom_id);
	if (interaction.type !== BUTTON_TAP || !status)
		return json({ error: 'unknown_interaction' }, 400);

	if (!env.DISCORD_OWNER_ID) console.error('DISCORD_OWNER_ID is missing');
	if (!env.DISCORD_OWNER_ID || interaction.member?.user?.id !== env.DISCORD_OWNER_ID) {
		return tellThem("Sorry, you can't use this button.");
	}

	try {
		await saveStatus(env, status);
	} catch {
		console.error('Saving the request status failed');
		return tellThem("That didn't save, so nothing has changed. Please try again.");
	}
	return json({ type: UPDATE_MESSAGE, data: switchMessage(status) });
}
