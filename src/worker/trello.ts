import {
	BATTERY,
	BUILD_TYPES,
	LUBING,
	SERVICES,
	SIZES,
	STATES,
	STREAMING,
	type BuildRequest
} from '../lib/services.ts';

const API = 'https://api.trello.com/1';

export interface TrelloConfig {
	key: string;
	token: string;
	listId: string;
	doNotStreamLabelId: string;
	hasBatteryLabelId: string;
}

export interface Card {
	jobNumber: string;
	url: string;
}

/** What a card is called, such as "Sam, up to 75% soldered build + repair". */
export function cardTitle(request: BuildRequest): string {
	const size = request.size && request.size !== 'unsure' ? SIZES[request.size] : undefined;
	const type =
		request.buildType && request.buildType !== 'unsure'
			? BUILD_TYPES[request.buildType].replace(/^[HS]/, (first) => first.toLowerCase())
			: undefined;
	const work = request.services.map((service) =>
		service === 'build'
			? [size?.replace('Up', 'up'), type, 'build'].filter(Boolean).join(' ')
			: SERVICES[service].toLowerCase()
	);
	return `${request.name.split(' ')[0]}, ${work.join(' + ')}`;
}

/**
 * Escapes Markdown, so an answer shows as typed and can't fake a field or hide a link's address.
 * Bare URLs and underscores inside words are left alone: neither is formatting, and a backslash
 * would break links and email addresses.
 */
function plain(value: string): string {
	return value
		.split(/(https?:\/\/[^\s\\`*[\]<>()~|]+)/)
		.map((part, i) =>
			i % 2 ? part : part.replace(/[\\`*[\]<>#~|]|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '\\$&')
		)
		.join('');
}

export function cardDescription(request: BuildRequest): string {
	const lines: [string, string | number | undefined][] = [
		['Name', request.name],
		['Email', request.email],
		['Discord', request.discord],
		['Ships from', `${STATES[request.state]} ${request.zip}`],
		['Needs', request.services.map((service) => SERVICES[service]).join(', ')],
		['Build type', request.buildType && BUILD_TYPES[request.buildType]],
		['Size', request.size && SIZES[request.size]],
		['Board', request.board],
		['Switch count', request.switchCount],
		['Switch lubing', request.lubing && LUBING[request.lubing]],
		['Parts budget', request.budget],
		['Battery', BATTERY[request.battery]],
		['Streaming', STREAMING[request.streaming]],
		['Name on stream', request.streamName]
	];
	const sections: [string, string | undefined][] = [
		['Parts they have', request.partsOwned],
		['Parts to buy', request.partsToBuy],
		['Known faults or earlier repairs', request.faults],
		['Anything else', request.notes]
	];
	return [
		lines
			.filter(([, value]) => value !== undefined)
			.map(([label, value]) => `**${label}:** ${plain(String(value))}`)
			.join('\n'),
		...sections
			.filter(([, value]) => value)
			.map(([label, value]) => `**${label}**\n\n${plain(value!)}`)
	].join('\n\n');
}

/** Trello didn't give a clear answer, so there may or may not be a card. */
export class UnknownOutcome extends Error {}

/**
 * Creates the card, then puts its job number in the name. Throws `UnknownOutcome` if the card may
 * exist, or another error if Trello refused it.
 */
export async function createCard(config: TrelloConfig, request: BuildRequest): Promise<Card> {
	const send = (method: string, path: string, body: object) =>
		fetch(`${API}${path}`, {
			method,
			headers: {
				// In a header, not the query string, so the token can't end up in a logged URL.
				Authorization: `OAuth oauth_consumer_key="${config.key}", oauth_token="${config.token}"`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(body),
			signal: AbortSignal.timeout(10_000)
		});

	const title = cardTitle(request);
	const idLabels = [
		...(request.streaming === 'no' ? [config.doNotStreamLabelId] : []),
		...(request.battery === 'yes' ? [config.hasBatteryLabelId] : [])
	];
	let created: Response;
	try {
		created = await send('POST', '/cards', {
			idList: config.listId,
			name: title,
			desc: cardDescription(request),
			idLabels
		});
	} catch {
		throw new UnknownOutcome();
	}
	if (!created.ok) throw new Error(`Trello returned ${created.status}`);

	let card: { id: string; idShort: number; shortUrl: string };
	try {
		card = await created.json();
	} catch {
		throw new UnknownOutcome();
	}
	const jobNumber = `RK-${String(card.idShort).padStart(3, '0')}`;

	try {
		const renamed = await send('PUT', `/cards/${card.id}`, { name: `${jobNumber} ${title}` });
		if (!renamed.ok) console.error(`Renaming ${jobNumber} failed: ${renamed.status}`);
	} catch {
		console.error(`Renaming ${jobNumber} failed`);
	}

	return { jobNumber, url: card.shortUrl };
}
