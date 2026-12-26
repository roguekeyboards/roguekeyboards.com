import { afterEach, expect, it, vi } from 'vitest';
import { showTurnstile } from './turnstile.ts';

afterEach(() => {
	vi.restoreAllMocks();
	delete window.turnstile;
});

it('tries the script again after it fails to load', async () => {
	const scripts: HTMLScriptElement[] = [];
	vi.spyOn(document.head, 'append').mockImplementation((script) => {
		scripts.push(script as HTMLScriptElement);
	});
	const element = document.createElement('div');
	const onError = vi.fn();

	const first = showTurnstile(element, () => {}, onError);
	scripts[0].dispatchEvent(new Event('error'));
	expect(await first).toBeUndefined();
	expect(onError).toHaveBeenCalledOnce();

	const second = showTurnstile(element, () => {}, onError);
	expect(scripts).toHaveLength(2);
	window.turnstile = { render: () => 'widget', reset: () => {}, remove: () => {} };
	scripts[1].dispatchEvent(new Event('load'));
	expect(await second).toBeDefined();
	expect(onError).toHaveBeenCalledOnce();
});
