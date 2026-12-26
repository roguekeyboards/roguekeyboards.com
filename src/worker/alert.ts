import type { Card } from './trello.ts';

/** Posts to the private alerts channel. Only the job number and link: no client details. */
export async function postAlert(webhookUrl: string | undefined, card: Card): Promise<void> {
	if (!webhookUrl) {
		console.error('DISCORD_WEBHOOK_URL is missing');
		return;
	}
	try {
		const response = await fetch(webhookUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				content: `New build request ${card.jobNumber}\n${card.url}`,
				allowed_mentions: { parse: [] }
			}),
			signal: AbortSignal.timeout(5_000)
		});
		if (!response.ok) console.error(`The alert for ${card.jobNumber} failed: ${response.status}`);
	} catch {
		// The error isn't logged: it could hold the webhook URL, which lets anyone post.
		console.error(`The alert for ${card.jobNumber} failed`);
	}
}
