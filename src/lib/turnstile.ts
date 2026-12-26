// The sitekey is public. It only works on roguekeyboards.com and beta, so set VITE_TURNSTILE_SITEKEY
// to one of Cloudflare's test keys to use the form locally (see README.md).
const SITEKEY = import.meta.env.VITE_TURNSTILE_SITEKEY ?? '0x4AAAAAAHCFj_YlU8wqYNXy';
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export interface Turnstile {
	render(element: HTMLElement, options: Record<string, unknown>): string;
	reset(id: string): void;
	remove(id: string): void;
}

declare global {
	interface Window {
		turnstile?: Turnstile;
	}
}

let loading: Promise<Turnstile> | undefined;

function load(): Promise<Turnstile> {
	if (window.turnstile) return Promise.resolve(window.turnstile);
	loading ??= new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = SCRIPT;
		const fail = () => {
			// So coming back to the page tries again.
			loading = undefined;
			script.remove();
			reject(new Error('Turnstile did not load'));
		};
		script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
		script.onerror = fail;
		document.head.append(script);
	});
	return loading;
}

export interface Widget {
	/** Gets a new token. Each one can only be checked once. */
	reset(): void;
	remove(): void;
}

/** Shows the spam check. `onToken` gets each new token, and undefined when one expires. */
export async function showTurnstile(
	element: HTMLElement,
	onToken: (token: string | undefined) => void,
	onError: () => void
): Promise<Widget | undefined> {
	try {
		const turnstile = await load();
		const id = turnstile.render(element, {
			sitekey: SITEKEY,
			theme: 'dark',
			size: 'flexible',
			callback: onToken,
			'expired-callback': () => onToken(undefined),
			'error-callback': onError
		});
		return {
			reset: () => {
				onToken(undefined);
				turnstile.reset(id);
			},
			remove: () => turnstile.remove(id)
		};
	} catch {
		onError();
	}
}
