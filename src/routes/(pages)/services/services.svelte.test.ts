import { page } from 'vitest/browser';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from './+page.svelte';

// Keeps the form from loading the real Turnstile script.
beforeAll(() => {
	window.turnstile = { render: () => 'widget', reset: () => {}, remove: () => {} };
});

afterAll(() => {
	delete window.turnstile;
});

describe('services page', () => {
	it('has a title and a heading for each section', async () => {
		await render(Page);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Keyboard services');
		expect(document.title).toBe('Keyboard services · Rogue Keyboards LLC');
		for (const name of [
			'Our builds',
			'What we do',
			'Prices',
			'How it works',
			'Good to know',
			'Send a request'
		]) {
			await expect.element(page.getByRole('heading', { level: 2, name })).toBeVisible();
		}
	});

	it('shows our builds, says who made them and links to the rest', async () => {
		await render(Page);

		await expect.element(page.getByText(/rogue\.serenity builds the keyboards/)).toBeVisible();
		for (const name of ['Jahre', 'Derivative R1', 'Kohaku R2']) {
			await expect.element(page.getByRole('figure').filter({ hasText: name })).toBeVisible();
		}
		await expect
			.element(page.getByRole('link', { name: 'See the rest on mykeebs' }))
			.toHaveAttribute('href', 'https://mykeebs.info/u/rogue.serenity/builds');
	});

	it('links to the agreement', async () => {
		await render(Page);

		await expect
			.element(page.getByRole('link', { name: 'service agreement' }))
			.toHaveAttribute('href', '/services/agreement');
	});
});
