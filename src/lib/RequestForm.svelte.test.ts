import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RequestForm from './RequestForm.svelte';

const reset = vi.fn();
let send: ReturnType<typeof vi.fn<(url: string, init: RequestInit) => Promise<Response>>>;

let status: () => Promise<Response>;

const reply = (body: unknown, status: number) => () =>
	Promise.resolve(new Response(JSON.stringify(body), { status }));

beforeEach(() => {
	reset.mockClear();
	window.turnstile = {
		render: (_element, options) => {
			(options.callback as (token: string) => void)('token');
			return 'widget';
		},
		reset,
		remove: () => {}
	};
	send = vi.fn(reply({ jobNumber: 'RK-012' }, 201));
	status = reply({ open: true }, 200);
	vi.stubGlobal('fetch', (url: string, init: RequestInit) =>
		url === '/api/status' ? status() : send(url, init)
	);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	delete window.turnstile;
});

const box = (name: string | RegExp) => page.getByRole('textbox', { name });
const pick = (group: string, choice: string) =>
	page
		.getByRole('group', { name: group })
		.getByRole('radio', { name: choice, exact: true })
		.click();
const need = (service: string) => page.getByRole('checkbox', { name: service }).click();
const submit = () => page.getByRole('button', { name: 'Send request' }).click();

async function fillIn() {
	await box(/^Name$/).fill('Sam Example');
	await box(/^Email$/).fill('sam@example.com');
	await page.getByRole('combobox', { name: 'State' }).selectOptions('Colorado');
	await box(/^ZIP code$/).fill('80202');
	await need('Desoldering');
	await pick('Size', 'Up to 75%');
	await pick('Does it have a battery?', 'No');
	await pick('Can we build your keyboard live on Twitch?', 'No preference, you may stream it');
}

const alertText = (text: string | RegExp) =>
	expect.element(page.getByRole('alert').filter({ hasText: text })).toBeVisible();

describe('request form', () => {
	it('asks only the questions that fit the chosen services', async () => {
		await render(RequestForm);
		const shown = () =>
			['Build type', 'Size', 'Switch lubing'].filter(
				(name) => page.getByRole('group', { name, exact: true }).elements().length > 0
			);
		const faults = box(/^Known faults/);

		await expect.element(page.getByRole('button', { name: 'Send request' })).toBeVisible();
		expect(shown()).toEqual([]);
		await need('Desoldering');
		await expect.poll(shown).toEqual(['Size']);
		await need('Desoldering');
		await need('Switch lubing');
		await expect.poll(shown).toEqual(['Switch lubing']);
		await need('Build');
		await expect.poll(shown).toEqual(['Build type', 'Size', 'Switch lubing']);

		await expect.element(faults).not.toBeInTheDocument();
		await need('Repair');
		await expect.element(faults).toBeVisible();
		await expect.element(page.getByText(/asking for photos of the damage/)).toBeVisible();
	});

	it('preselects no streaming answer, and asks for a stream name only if allowed', async () => {
		await render(RequestForm);
		const question = 'Can we build your keyboard live on Twitch?';
		const name = box(/^Name to use on stream/);

		await expect.element(page.getByRole('group', { name: question })).toBeVisible();
		const choices = page.getByRole('group', { name: question }).getByRole('radio').elements();
		expect(choices).toHaveLength(3);
		expect(choices.some((choice) => (choice as HTMLInputElement).checked)).toBe(false);

		await expect.element(name).not.toBeInTheDocument();
		await pick(question, "Yes, I'd love that");
		await expect.element(name).toBeVisible();
		await pick(question, "No, please don't stream it");
		await expect.element(name).not.toBeInTheDocument();
	});

	it.each([true, false])('mentions the launch price only while it is on: %s', async (launch) => {
		await render(RequestForm, { launch });

		await expect.element(page.getByText(/We never show your name/)).toBeVisible();
		expect(page.getByText(/launch price/).elements()).toHaveLength(launch ? 1 : 0);
	});

	it('ties each error to its field, focuses the first and sends nothing', async () => {
		await render(RequestForm);
		await box(/^Email$/).fill('sam');
		await box(/^Switch count/).fill('lots');
		await submit();

		await expect.element(box(/^Name$/)).toHaveFocus();
		await expect.element(box(/^Name$/)).toHaveAccessibleDescription('Please tell us your name.');
		await expect
			.element(box(/^Email$/))
			.toHaveAccessibleDescription("That doesn't look like an email address.");
		await expect
			.element(box(/^Switch count/))
			.toHaveAccessibleDescription('Please use a whole number from 1 to 1000.');
		await expect
			.element(page.getByRole('group', { name: 'What do you need?' }))
			.toHaveAccessibleDescription('Please choose at least one.');
		await alertText('Some answers need another look');
		expect(send).not.toHaveBeenCalled();
	});

	it('sends the answers and shows the job number', async () => {
		await render(RequestForm);
		await fillIn();
		await box(/^Switch count/).fill('68');
		await box(/^Budget for parts/).fill('$50');
		await submit();

		await expect.element(page.getByText('RK-012')).toBeVisible();
		await expect.element(page.getByText(/reply within 3 days/)).toBeVisible();
		await expect.element(page.getByRole('status')).toHaveFocus();
		expect(page.getByRole('button').elements()).toHaveLength(0);

		const [url, init] = send.mock.calls[0];
		expect(url).toBe('/api/request');
		expect(JSON.parse(init.body as string)).toMatchObject({
			turnstileToken: 'token',
			name: 'Sam Example',
			state: 'CO',
			services: ['desolder'],
			switchCount: 68,
			budget: '$50',
			streaming: 'either'
		});
	});

	it('can be filled in and sent with the keyboard', async () => {
		await render(RequestForm);
		await fillIn();
		await box(/^ZIP code$/).click();
		await userEvent.keyboard('{Enter}');

		await expect.element(page.getByText('RK-012')).toBeVisible();
	});

	it.each([
		['card_failed', 502, /didn't go through.*support@roguekeyboards\.com/],
		['unavailable', 503, /didn't go through.*support@roguekeyboards\.com/],
		['card_unknown', 502, /Please don't send it again.*support@roguekeyboards\.com/],
		['turnstile_failed', 403, /finish the spam check/],
		['closed', 409, /stopped taking requests while you were filling this in/]
	])('keeps the answers after %s', async (error, status, message) => {
		send.mockImplementation(reply({ error }, status));
		await render(RequestForm);
		await fillIn();
		await submit();

		await alertText(message);
		await expect.element(box(/^Name$/)).toHaveValue('Sam Example');
		await expect.element(box(/^ZIP code$/)).toHaveValue('80202');
		// The token is used up, so trying again needs a new one.
		expect(reset).toHaveBeenCalledOnce();
	});

	it("doesn't claim it failed when the reply is lost", async () => {
		send.mockRejectedValue(new TypeError('Failed to fetch'));
		await render(RequestForm);
		await fillIn();
		await submit();

		await alertText(/Please don't send it again/);
		await expect.element(box(/^Name$/)).toHaveValue('Sam Example');
	});

	it("doesn't claim it failed when the connection drops after sending", async () => {
		const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
		send.mockImplementation(() => {
			online.mockReturnValue(false);
			return Promise.reject(new TypeError('Failed to fetch'));
		});
		await render(RequestForm);
		await fillIn();
		await submit();

		await alertText(/Please don't send it again/);
	});

	it('says it failed when already offline', async () => {
		vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
		await render(RequestForm);
		await fillIn();
		await submit();

		await alertText(/didn't go through/);
		expect(send).not.toHaveBeenCalled();
	});

	it('leaves out answers to questions that are now hidden', async () => {
		await render(RequestForm);
		await fillIn();
		await need('Repair');
		await box(/^Known faults/).fill('hidden');
		await need('Repair');
		await submit();

		await expect.element(page.getByText('RK-012')).toBeVisible();
		expect(send.mock.calls[0][1].body).not.toContain('hidden');
	});

	it('announces the same problem again on another try', async () => {
		window.turnstile!.render = () => 'widget';
		await render(RequestForm);
		await fillIn();
		await submit();
		await alertText(/finish the spam check/);

		const changed = vi.fn();
		const observer = new MutationObserver(changed);
		observer.observe(page.getByRole('alert').element(), { childList: true });
		await submit();

		await expect.poll(() => changed.mock.calls.length).toBeGreaterThan(0);
		await alertText(/finish the spam check/);
		observer.disconnect();
	});

	it('sends once however often the button is pressed', async () => {
		send.mockImplementation(() => new Promise(() => {}));
		await render(RequestForm);
		await fillIn();
		const button = page.getByRole('button', { name: 'Send request' }).element() as HTMLElement;
		button.click();
		button.click();

		await expect.element(page.getByRole('button', { name: 'Sending…' })).toBeVisible();
		expect(send).toHaveBeenCalledOnce();
	});

	it('hides the form while requests are closed', async () => {
		status = reply({ open: false }, 200);
		await render(RequestForm);

		await expect.element(page.getByText(/not taking new requests right now/)).toBeVisible();
		expect(page.getByRole('button').elements()).toHaveLength(0);
	});

	it.each([
		['fails', () => Promise.reject(new TypeError())],
		['is unreadable', () => Promise.resolve(new Response('<html>'))]
	])('shows the form when the status check %s', async (_case, check) => {
		status = check;
		await render(RequestForm);

		await expect.element(page.getByRole('button', { name: 'Send request' })).toBeVisible();
	});

	it('shows errors the server finds', async () => {
		send.mockImplementation(reply({ error: 'invalid_fields', fields: { zip: 'invalid' } }, 400));
		await render(RequestForm);
		await fillIn();
		await submit();

		await expect.element(box(/^ZIP code$/)).toHaveFocus();
		await expect
			.element(box(/^ZIP code$/))
			.toHaveAccessibleDescription('Please use a 5-digit ZIP code.');
	});

	it('waits for the spam check', async () => {
		window.turnstile!.render = () => 'widget';
		await render(RequestForm);
		await fillIn();
		await submit();

		await alertText(/finish the spam check/);
		expect(send).not.toHaveBeenCalled();
	});

	it('links to the privacy policy and says it is not a booking', async () => {
		await render(RequestForm);

		await expect
			.element(page.getByRole('link', { name: 'privacy policy' }))
			.toHaveAttribute('href', '/privacy');
		await expect.element(page.getByText(/This is a request, not a booking/)).toBeVisible();
	});
});
