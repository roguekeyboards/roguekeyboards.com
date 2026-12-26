import type { RequestStatus } from './status.ts';

const BUTTONS = {
	open: { label: 'Close requests', style: 4, custom_id: 'requests:closed' },
	closed: { label: 'Open requests', style: 3, custom_id: 'requests:open' }
};

/** The one message in the button's channel. Its button names the status to set, so it can't toggle. */
export function switchMessage(status: RequestStatus) {
	return {
		content: `**Requests are ${status}**`,
		components: [{ type: 1, components: [{ type: 2, ...BUTTONS[status] }] }]
	};
}

export function statusFromButton(customId: unknown): RequestStatus | undefined {
	if (customId === 'requests:open') return 'open';
	if (customId === 'requests:closed') return 'closed';
}
