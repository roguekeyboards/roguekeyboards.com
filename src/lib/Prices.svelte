<script lang="ts">
	import { LAUNCH_DISCOUNT, PRICES, dollars, type Price } from './services.ts';

	let { launch = LAUNCH_DISCOUNT }: { launch?: boolean } = $props();
</script>

{#snippet cell(price: Price)}
	<td>
		{#if launch && price.launch !== undefined}
			{dollars(price.launch)} launch
			<span class="was">{dollars(price.regular)} regular</span>
		{:else}
			{dollars(price.regular)}
		{/if}
	</td>
{/snippet}

{#if launch}
	<section class="section" aria-labelledby="launch-title">
		<h2 id="launch-title">Launch price</h2>
		<p>
			We're just getting started, so the first 10 discounted jobs get a lower price if we can stream
			the work on Twitch. Prefer to stay off stream? That's fine, the regular price applies.
		</p>
	</section>
{/if}

<section class="section" aria-labelledby="prices-title">
	<h2 id="prices-title">Prices</h2>
	<table class="prices">
		<thead>
			<tr>
				<td></td>
				<th scope="col">Up to 75%</th>
				<th scope="col">TKL and larger</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<th scope="row">Build, hot-swap or soldered</th>
				{@render cell(PRICES.build.small)}
				{@render cell(PRICES.build.large)}
			</tr>
			<tr>
				<th scope="row">Desolder</th>
				{@render cell(PRICES.desolder.small)}
				{@render cell(PRICES.desolder.large)}
			</tr>
		</tbody>
	</table>
	<ul class="list">
		<li>
			<strong>Builds</strong> include assembly, testing, and tuning and lubing the stabilizers.
		</li>
		<li>
			<strong>Mill-Max sockets:</strong>
			{dollars(PRICES.millmax.regular)} per switch on top of the build, plus the pins.
		</li>
		<li>
			<strong>Switch lubing:</strong>
			{dollars(PRICES.lube.regular)} per switch{launch
				? ` (launch price ${dollars(PRICES.lube.launch)})`
				: ''}, or {dollars(PRICES.lubeAndFilm.regular)} with films, plus the films. There's a {dollars(
				PRICES.switchMinimum.regular
			)} minimum if you're only sending switches. It's optional: most switches don't need it.
		</li>
		<li>
			<strong>Repairs:</strong>
			{dollars(PRICES.diagnosis.regular)} to diagnose, which counts toward the repair. We quote each one
			on its own, and some boards can't be fixed.
		</li>
		<li>
			<strong>Parts we buy for you:</strong> what they cost us, including shipping, plus 7%.
		</li>
		<li>
			<strong>Shipping:</strong> you pay both ways. Return shipping is at cost, tracked and insured.
		</li>
		<li><strong>Sales tax</strong> is added where it's due.</li>
	</ul>
</section>
