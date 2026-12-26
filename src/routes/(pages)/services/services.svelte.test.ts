import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from './+page.svelte';

describe('services page', () => {
	it('has a title and a heading for each section', async () => {
		await render(Page);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Keyboard services');
		expect(document.title).toBe('Keyboard services · Rogue Keyboards LLC');
		for (const name of ['What we do', 'Prices', 'How it works', 'Good to know']) {
			await expect.element(page.getByRole('heading', { level: 2, name })).toBeVisible();
		}
	});

	it('links to the agreement', async () => {
		await render(Page);

		await expect
			.element(page.getByRole('link', { name: 'service agreement' }))
			.toHaveAttribute('href', '/services/agreement');
	});
});
