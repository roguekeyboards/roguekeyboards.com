import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Home from './+page.svelte';
import Services from './(pages)/services/+page.svelte';

// Keeps the form from loading the real Turnstile script.
beforeAll(() => {
	window.turnstile = { render: () => 'widget', reset: () => {}, remove: () => {} };
});

afterAll(() => {
	delete window.turnstile;
});

function meta(name: string) {
	const tags = document.head.querySelectorAll(`meta[property="${name}"], meta[name="${name}"]`);
	expect(tags, name).toHaveLength(1);
	return tags[0].getAttribute('content');
}

describe('link previews', () => {
	it.each([
		{ path: '/', Page: Home },
		{ path: '/services', Page: Services }
	])('describes $path, at its prod address', async ({ path, Page }) => {
		await render(Page);

		expect(meta('description')).toMatch(/keyboard builds/i);
		expect(meta('og:title')).toBe(document.title);
		expect(meta('og:description')).toBe(meta('description'));
		expect(meta('og:url')).toBe(`https://roguekeyboards.com${path}`);
		expect(meta('og:image')).toBe('https://roguekeyboards.com/link-preview.jpg');
		expect(meta('og:image:alt')).toBeTruthy();
		expect(meta('twitter:card')).toBe('summary_large_image');
	});

	it('gives the size the picture really is', async () => {
		await render(Home);
		const image = new Image();
		image.src = new URL(meta('og:image')!).pathname;
		await image.decode();

		expect(String(image.naturalWidth)).toBe(meta('og:image:width'));
		expect(String(image.naturalHeight)).toBe(meta('og:image:height'));
	});
});
