import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ErrorPage from './+error.svelte';

const state = vi.hoisted(() => ({ page: { status: 404, error: { message: 'Not Found' } } }));
vi.mock('$app/state', () => state);

describe('error page', () => {
	it('says the page is missing and links home', async () => {
		Object.assign(state.page, { status: 404, error: { message: 'Not Found' } });
		await render(ErrorPage);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Page not found');
		for (const name of ['Rogue Keyboards home', 'Go home']) {
			await expect.element(page.getByRole('link', { name })).toHaveAttribute('href', '/');
		}
		expect(document.title).toBe('Page not found · Rogue Keyboards LLC');
	});

	it('shows the message for any other error', async () => {
		Object.assign(state.page, { status: 500, error: { message: 'Internal Error' } });
		await render(ErrorPage);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Something went wrong');
		await expect.element(page.getByText('Internal Error')).toBeVisible();
	});
});
