<script lang="ts">
	import { resolve } from '$app/paths';
	import Prices from '#lib/Prices.svelte';
	import RequestForm from '#lib/RequestForm.svelte';
</script>

<svelte:head>
	<title>Keyboard services · Rogue Keyboards LLC</title>
	<meta
		name="description"
		content="Keyboard builds, switch lubing, desoldering and repairs, by mail within the US."
	/>
	<meta property="og:title" content="Keyboard services · Rogue Keyboards LLC" />
	<meta
		property="og:description"
		content="Keyboard builds, switch lubing, desoldering and repairs, by mail within the US."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://roguekeyboards.com/services" />
</svelte:head>

<div>
	<h1 class="page-title">Keyboard services</h1>
	<p class="lede">Send us your keyboard, or the parts for one, and we'll do the fiddly bits.</p>
</div>

<section class="section" aria-labelledby="do-title">
	<h2 id="do-title">What we do</h2>
	<ul class="list">
		<li><strong>Builds:</strong> hot-swap or soldered, with your parts, ours or a mix.</li>
		<li><strong>Switch lubing:</strong> with or without films.</li>
		<li><strong>Desoldering:</strong> so you can swap the switches or reuse the parts.</li>
		<li><strong>Repairs:</strong> we find out what's wrong, then tell you if it can be fixed.</li>
	</ul>
</section>

<Prices />

<section class="section" aria-labelledby="how-title">
	<h2 id="how-title">How it works</h2>
	<ol class="list">
		<li><a href="#request" class="link">Send a request</a>. We reply within 3 days.</li>
		<li>
			<strong>We send a quote.</strong> Reply "I agree" to go ahead. That accepts our
			<a href={resolve('/(pages)/services/agreement')} class="link">service agreement</a>.
		</li>
		<li>
			<strong>Send us your parts,</strong> or pay for the ones we're buying and we'll order them.
		</li>
		<li><strong>We do the work,</strong> test it and send you photos.</li>
		<li><strong>Pay for labor and shipping,</strong> and we send it back.</li>
	</ol>
</section>

<section class="section" aria-labelledby="know-title">
	<h2 id="know-title">Good to know</h2>
	<ul class="list">
		<li>
			Jobs take 3 to 4 weeks once every part has arrived. Waiting for parts comes on top of that.
		</li>
		<li>We work by mail only, to and from US addresses.</li>
	</ul>
</section>

<RequestForm />
