import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from './+page.svelte';

describe('agreement page', () => {
	it('has a title and all nine numbered sections', async () => {
		await render(Page);

		await expect
			.element(page.getByRole('heading', { level: 1 }))
			.toHaveTextContent('Build service agreement');
		expect(document.title).toBe('Build service agreement · Rogue Keyboards LLC');
		const sections = page.getByRole('heading', { level: 2 }).elements();
		expect(sections.map((heading) => heading.textContent?.split('.')[0])).toEqual([
			'1',
			'2',
			'3',
			'4',
			'5',
			'6',
			'7',
			'8',
			'9'
		]);
	});
});
