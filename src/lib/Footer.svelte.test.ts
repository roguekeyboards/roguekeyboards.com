import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Footer from './Footer.svelte';

describe('footer', () => {
	it('shows the copyright notice', async () => {
		await render(Footer);
		await expect
			.element(page.getByRole('contentinfo'))
			.toMatchTextContent(`© ${new Date().getFullYear()} Rogue Keyboards LLC`);
	});

	it('links to the services and privacy pages', async () => {
		await render(Footer);
		await expect
			.element(page.getByRole('link', { name: 'Services' }))
			.toHaveAttribute('href', '/services');
		await expect
			.element(page.getByRole('link', { name: 'Privacy' }))
			.toHaveAttribute('href', '/privacy');
	});
});
