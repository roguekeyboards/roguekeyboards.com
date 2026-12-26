<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		BATTERY,
		BUILD_TYPES,
		EMAIL_LIMIT,
		LAUNCH_DISCOUNT,
		LONG_TEXT_LIMIT,
		LUBING,
		SERVICES,
		SIZES,
		STATES,
		STREAMING,
		SWITCH_COUNT_LIMIT,
		TEXT_LIMIT,
		questionsFor,
		type BuildRequest,
		type FieldErrors,
		type Service
	} from './services.ts';
	import { showTurnstile, type Widget } from './turnstile.ts';
	import { validate } from './validate.ts';

	type Field = keyof BuildRequest;
	type TextField = Exclude<Field, 'services'>;
	type Problem = 'fields' | 'spam' | 'failed' | 'unknown' | 'closed';

	const SUPPORT_EMAIL = 'support@roguekeyboards.com';

	let { launch = LAUNCH_DISCOUNT }: { launch?: boolean } = $props();

	const answers: Record<TextField, string> = $state({
		name: '',
		email: '',
		discord: '',
		state: '',
		zip: '',
		buildType: '',
		size: '',
		board: '',
		switchCount: '',
		lubing: '',
		partsOwned: '',
		partsToBuy: '',
		budget: '',
		faults: '',
		battery: '',
		streaming: '',
		streamName: '',
		notes: ''
	});
	let services: Service[] = $state([]);
	const asks = $derived(questionsFor(services));

	let ready = $state(false);
	let open = $state(true);
	let sending = $state(false);
	let errors: FieldErrors = $state({});
	let problem: Problem | undefined = $state();
	let jobNumber: string | undefined = $state();

	let form: HTMLFormElement | undefined = $state();
	let alertBox: HTMLElement | undefined = $state();
	let thanks: HTMLElement | undefined = $state();

	let widget: Widget | undefined;
	let token: string | undefined;
	let spamCheckBroken = $state(false);

	// The form needs JavaScript to send, so it isn't in the prerendered page.
	onMount(async () => {
		try {
			const response = await fetch('/api/status', { signal: AbortSignal.timeout(3000) });
			open = (await response.json()).open !== false;
		} catch {
			// Show the form. The server checks again when it's sent.
		}
		ready = true;
	});

	function spamCheck(element: HTMLElement) {
		let removed = false;
		showTurnstile(
			element,
			(value) => {
				token = value;
				if (value) spamCheckBroken = false;
			},
			() => (spamCheckBroken = true)
		).then((shown) => {
			if (removed) shown?.remove();
			else widget = shown;
		});
		return () => {
			removed = true;
			widget?.remove();
			widget = undefined;
		};
	}

	const REQUIRED: Partial<Record<Field, string>> = {
		name: 'Please tell us your name.',
		email: 'Please add your email, so we can reply.',
		state: 'Please choose your state.',
		zip: 'Please add your ZIP code.',
		services: 'Please choose at least one.',
		faults: "Please tell us what's wrong."
	};
	const INVALID: Partial<Record<Field, string>> = {
		email: "That doesn't look like an email address.",
		zip: 'Please use a 5-digit ZIP code.',
		switchCount: `Please use a whole number from 1 to ${SWITCH_COUNT_LIMIT}.`
	};
	const LONG_FIELDS: Field[] = ['partsOwned', 'partsToBuy', 'faults', 'notes'];

	function errorText(field: Field): string {
		if (errors[field] === 'required') return REQUIRED[field] ?? 'Please choose one.';
		if (errors[field] === 'invalid') return INVALID[field] ?? 'Please check this answer.';
		const limit =
			field === 'email' ? EMAIL_LIMIT : LONG_FIELDS.includes(field) ? LONG_TEXT_LIMIT : TEXT_LIMIT;
		return `Please keep this to ${limit} characters.`;
	}

	async function showFieldErrors(fields: FieldErrors) {
		errors = fields;
		problem = 'fields';
		await tick();
		form?.querySelector<HTMLElement>('[data-invalid] :is(input, select, textarea)')?.focus();
	}

	async function showProblem(kind: Problem) {
		problem = kind;
		await tick();
		alertBox?.scrollIntoView({ block: 'nearest' });
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (sending) return;
		sending = true;
		errors = {};
		problem = undefined;
		// Clears the alert first, so the same message is announced again.
		await tick();
		try {
			await send();
		} finally {
			sending = false;
		}
	}

	async function send() {
		const count = answers.switchCount.trim();
		const checked = validate({
			...answers,
			services: [...services],
			switchCount: /^\d+$/.test(count) ? Number(count) : count
		});
		if (!checked.ok) return showFieldErrors(checked.fields);
		if (!token) return showProblem('spam');
		if (!navigator.onLine) return showProblem('failed');

		let response: Response;
		let result: { jobNumber?: string; error?: string; fields?: FieldErrors };
		try {
			response = await fetch('/api/request', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				// The checked request leaves out answers to questions that are now hidden.
				body: JSON.stringify({ ...checked.request, turnstileToken: token })
			});
			result = await response.json();
		} catch {
			// It may have arrived, with only the reply lost.
			widget?.reset();
			return showProblem('unknown');
		}

		if (response.ok) {
			jobNumber = result.jobNumber;
			await tick();
			thanks?.focus();
			return;
		}
		widget?.reset();
		if (result.error === 'invalid_fields') return showFieldErrors(result.fields ?? {});
		if (result.error === 'turnstile_failed') return showProblem('spam');
		if (result.error === 'closed') return showProblem('closed');
		return showProblem(result.error === 'card_unknown' ? 'unknown' : 'failed');
	}
</script>

{#snippet support()}
	<a href="mailto:{SUPPORT_EMAIL}" class="link">{SUPPORT_EMAIL}</a>
{/snippet}

{#snippet error(field: Field)}
	{#if errors[field]}
		<p class="field-error" id="request-{field}-error">{errorText(field)}</p>
	{/if}
{/snippet}

{#snippet label(field: TextField, text: string, required: boolean)}
	<label for="request-{field}">
		{text}
		{#if !required}<span class="optional">(optional)</span>{/if}
	</label>
{/snippet}

{#snippet input(
	field: TextField,
	text: string,
	{
		required = false,
		hint = '',
		...rest
	}: { required?: boolean; hint?: string; [attribute: string]: unknown } = {}
)}
	<div class="field" data-invalid={errors[field] && ''}>
		{@render label(field, text, required)}
		{#if hint}<p class="hint" id="request-{field}-hint">{hint}</p>{/if}
		<input
			type="text"
			id="request-{field}"
			name={field}
			{required}
			aria-invalid={errors[field] ? 'true' : undefined}
			aria-describedby={[hint && `request-${field}-hint`, errors[field] && `request-${field}-error`]
				.filter(Boolean)
				.join(' ') || undefined}
			{...rest}
			bind:value={answers[field]}
		/>
		{@render error(field)}
	</div>
{/snippet}

{#snippet area(field: TextField, text: string, required = false)}
	<div class="field" data-invalid={errors[field] && ''}>
		{@render label(field, text, required)}
		<textarea
			id="request-{field}"
			name={field}
			rows="4"
			{required}
			aria-invalid={errors[field] ? 'true' : undefined}
			aria-describedby={errors[field] && `request-${field}-error`}
			bind:value={answers[field]}></textarea>
		{@render error(field)}
	</div>
{/snippet}

{#snippet radios(field: TextField, text: string, choices: Record<string, string>, hint = '')}
	<fieldset
		class="field"
		data-invalid={errors[field] && ''}
		aria-describedby={[hint && `request-${field}-hint`, errors[field] && `request-${field}-error`]
			.filter(Boolean)
			.join(' ') || undefined}
	>
		<legend>{text}</legend>
		{#if hint}<p class="hint" id="request-{field}-hint">{hint}</p>{/if}
		{#each Object.entries(choices) as [value, choice] (value)}
			<label class="choice">
				<input type="radio" name={field} {value} required bind:group={answers[field]} />
				{choice}
			</label>
		{/each}
		{@render error(field)}
	</fieldset>
{/snippet}

<section class="section" id="request" aria-labelledby="request-title">
	<h2 id="request-title">Send a request</h2>

	<noscript>
		<p>
			The request form needs JavaScript. You can email us instead:
			<a href="mailto:{SUPPORT_EMAIL}" class="link">{SUPPORT_EMAIL}</a>
		</p>
	</noscript>

	{#if jobNumber}
		<div class="card" bind:this={thanks} tabindex="-1" role="status">
			<p class="card-title">Thank you! We have your request.</p>
			<p>
				Your job number is <strong>{jobNumber}</strong>. We'll reply within 3 days. Please don't
				send anything until we've confirmed your job.
			</p>
		</div>
	{:else if ready && !open}
		<p>We're not taking new requests right now. Please check back later.</p>
	{:else if ready}
		<form class="request-form" bind:this={form} onsubmit={submit} novalidate>
			{@render input('name', 'Name', { required: true, autocomplete: 'name' })}
			{@render input('email', 'Email', {
				required: true,
				type: 'email',
				autocomplete: 'email'
			})}
			{@render input('discord', 'Discord name', { autocomplete: 'off' })}

			<div class="field-row">
				<div class="field" data-invalid={errors.state && ''}>
					{@render label('state', 'State', true)}
					<select
						id="request-state"
						name="state"
						required
						autocomplete="address-level1"
						aria-invalid={errors.state ? 'true' : undefined}
						aria-describedby={errors.state && 'request-state-error'}
						bind:value={answers.state}
					>
						<option value="">Choose a state</option>
						{#each Object.entries(STATES) as [code, state] (code)}
							<option value={code}>{state}</option>
						{/each}
					</select>
					{@render error('state')}
				</div>
				{@render input('zip', 'ZIP code', {
					required: true,
					inputmode: 'numeric',
					autocomplete: 'postal-code'
				})}
			</div>

			<fieldset
				class="field"
				data-invalid={errors.services && ''}
				aria-describedby={errors.services && 'request-services-error'}
			>
				<legend>What do you need?</legend>
				{#each Object.entries(SERVICES) as [value, choice] (value)}
					<label class="choice">
						<input type="checkbox" name="services" {value} bind:group={services} />
						{choice}
					</label>
				{/each}
				{@render error('services')}
			</fieldset>

			{#if asks.buildType}{@render radios('buildType', 'Build type', BUILD_TYPES)}{/if}
			{#if asks.size}{@render radios('size', 'Size', SIZES)}{/if}
			{@render input('board', 'Board name')}
			{@render input('switchCount', 'Switch count', { inputmode: 'numeric' })}
			{#if asks.lubing}{@render radios('lubing', 'Switch lubing', LUBING)}{/if}
			{@render area('partsOwned', 'Parts you have')}
			{@render area('partsToBuy', "Parts you'd like us to buy")}
			{@render input('budget', 'Budget for parts', { hint: 'For example, $50 to $80.' })}
			{#if asks.faults}
				{@render area('faults', 'Known faults or earlier repairs', true)}
			{/if}
			{@render radios('battery', 'Does it have a battery?', BATTERY)}
			{@render radios(
				'streaming',
				'Can we build your keyboard live on Twitch?',
				STREAMING,
				'We never show your name, address or shipping label.' +
					(launch ? ' Our launch price is only for builds we can stream.' : '')
			)}
			{#if answers.streaming && answers.streaming !== 'no'}
				{@render input('streamName', 'Name to use on stream', { autocomplete: 'off' })}
			{/if}
			{@render area('notes', 'Anything else')}

			<div class="request-notes">
				<p>
					<strong>This is a request, not a booking.</strong> Please don't send anything until we've confirmed
					your job.
				</p>
				{#if asks.faults}
					<p>We'll reply asking for photos of the damage before you ship anything.</p>
				{/if}
				<p>
					We only use this to quote and do your job. See our
					<a href={resolve('/(pages)/privacy')} class="link">privacy policy</a>.
				</p>
			</div>

			<div {@attach spamCheck}></div>
			{#if spamCheckBroken}
				<p role="alert">
					The spam check isn't loading. Try refreshing the page, or email {@render support()}.
				</p>
			{/if}

			<div role="alert" bind:this={alertBox}>
				{#if problem === 'fields'}
					<p class="field-error">Some answers need another look. They're marked above.</p>
				{:else if problem === 'spam'}
					<p class="field-error">
						Please finish the spam check above, then send it again. If it keeps failing, email
						{@render support()}.
					</p>
				{:else if problem === 'closed'}
					<p class="field-error">
						Sorry, we stopped taking requests while you were filling this in, so it wasn't sent.
						Please check back later.
					</p>
				{:else if problem === 'failed'}
					<p class="field-error">
						Sorry, your request didn't go through. Please try again, or email
						{@render support()}.
					</p>
				{:else if problem === 'unknown'}
					<p class="field-error">
						Sorry, we can't tell whether your request reached us. Please don't send it again. Email
						{@render support()} and we'll check.
					</p>
				{/if}
			</div>

			<button type="submit" class="button" aria-disabled={sending}>
				{sending ? 'Sending…' : 'Send request'}
			</button>
		</form>
	{/if}
</section>
