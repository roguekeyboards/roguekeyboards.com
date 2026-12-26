import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Prices from './Prices.svelte';

const row = (name: string) => page.getByRole('row', { name: new RegExp(`^${name}`) });

describe('prices', () => {
	it('shows launch prices beside the regular ones while the discount is on', async () => {
		await render(Prices, { launch: true });

		await expect.element(page.getByRole('heading', { name: 'Launch price' })).toBeVisible();
		await expect
			.element(page.getByText(/first 10 builds or desoldering jobs we can stream/))
			.toBeVisible();
		await expect
			.element(row('Build'))
			.toMatchTextContent(/\$40 launch \$50 regular\s*\$50 launch \$60 regular/);
		await expect
			.element(row('Desolder'))
			.toMatchTextContent(/\$30 launch \$35 regular\s*\$40 launch \$45 regular$/);
	});

	it('shows only regular prices once it is off', async () => {
		await render(Prices, { launch: false });

		await expect.element(row('Build')).toMatchTextContent(/soldered\s*\$50\s*\$60$/);
		await expect.element(row('Desolder')).toMatchTextContent(/\$35\s*\$45$/);
		expect(document.body.textContent).not.toMatch(/launch|stream/i);
	});

	it.each([true, false])('charges the same for lubing with the discount on: %s', async (launch) => {
		await render(Prices, { launch });

		await expect
			.element(page.getByRole('listitem').filter({ hasText: 'Switch lubing' }))
			.toMatchTextContent('$1 per switch, plus the cost of films if you want them');
	});
});
