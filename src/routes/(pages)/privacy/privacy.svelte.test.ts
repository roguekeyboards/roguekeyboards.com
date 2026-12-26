import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from './+page.svelte';

describe('privacy page', () => {
	it('has a title and says when it was last updated', async () => {
		await render(Page);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Privacy policy');
		expect(document.title).toBe('Privacy policy · Rogue Keyboards LLC');
		await expect.element(page.getByText(/^Last updated: \w+ \d+, \d{4}$/)).toBeVisible();
	});

	it('links to the support address and the mykeebs policy', async () => {
		await render(Page);

		await expect
			.element(page.getByRole('link', { name: 'support@roguekeyboards.com' }).first())
			.toHaveAttribute('href', 'mailto:support@roguekeyboards.com');
		await expect
			.element(page.getByRole('link', { name: 'its own policy' }))
			.toHaveAttribute('href', 'https://mykeebs.com/privacy');
	});
});
