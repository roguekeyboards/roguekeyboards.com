<script lang="ts">
	import { resolve } from '$app/paths';
	import markOnDark from '@roguekeyboards/brand/mark-on-dark.svg';
	import wordmarkOnDark from '@roguekeyboards/brand/wordmark-on-dark.svg';
	import mykeebsOnDark from '@roguekeyboards/mykeebs-brand/logo-horizontal-on-dark.svg';
	import glitchWhite from '#lib/assets/twitch/glitch_flat_white.svg';
	import discordWhite from '#lib/assets/discord/Discord-Symbol-White.svg';
	import jahre from '#lib/assets/builds/jahre.webp';
	import PageMeta from '#lib/PageMeta.svelte';
	import { BUILDS_URL } from '#lib/links.js';

	const CONTACT_EMAIL = 'hello@roguekeyboards.com';
	const TWITCH_URL = 'https://www.twitch.tv/roguekeyboards';
	const DISCORD_URL = 'https://discord.gg/3xs65baqhd';
</script>

<PageMeta
	title="Rogue Keyboards LLC"
	description="Keyboard builds, switch lubing and repairs, by mail within the US, from the company behind mykeebs."
	path="/"
/>

<header class="hero">
	<h1>
		<img src={wordmarkOnDark} alt="" width="290" height="106" class="wordmark" />
		<span class="sr-only">Rogue Keyboards LLC</span>
	</h1>
</header>

<section class="section" aria-labelledby="who-title">
	<h2 id="who-title">Who we are</h2>
	<p>
		We fell down the mechanical keyboard rabbit hole in 2025. In 2026, we decided it was time to
		give something back to the hobby we love: software, services and content we hope others find
		useful, and maybe a little entertaining.
	</p>
	<p>rogue.serenity builds the keyboards. This Jahre is one of them.</p>
	<a href={BUILDS_URL} rel="external" class="build-link">
		<img
			src={jahre}
			alt="Jahre keyboard with an orange case and dark purple keycaps"
			width="1280"
			height="853"
			class="build-photo"
		/>
		<span class="card-cta">See our builds on mykeebs <span aria-hidden="true">→</span></span>
	</a>
</section>

<section class="section" aria-labelledby="do-title">
	<h2 id="do-title">What we do</h2>
	<a href="https://mykeebs.com" class="card">
		<img src={mykeebsOnDark} alt="" width="297" height="76" class="card-logo" />
		<span class="sr-only">mykeebs:</span>
		<span class="card-text">
			Track your keyboards, switches, keycap sets and builds, from planned to delivered. Free, with
			no ads and no tracking.
		</span>
		<span class="card-cta" aria-hidden="true">Track your keebs →</span>
	</a>
	<a href={resolve('/(pages)/services')} class="card">
		<span class="card-head">
			<img src={markOnDark} alt="" width="36" height="36" class="card-mark card-mark-wide" />
			<span class="card-title">Keyboard services</span>
		</span>
		<span class="card-text">
			Builds, switch lubing, desoldering and repairs, by mail within the US.
		</span>
		<span class="card-cta" aria-hidden="true">See services and prices →</span>
	</a>
	<a href={TWITCH_URL} class="card">
		<span class="card-head">
			<img src={glitchWhite} alt="" width="30" height="35" class="card-mark" />
			<span class="card-title">Live on Twitch</span>
		</span>
		<span class="card-text">Watch us build, tinker and talk keyboards, live.</span>
		<span class="card-cta" aria-hidden="true">Follow us →</span>
	</a>
	<a href={DISCORD_URL} class="card">
		<span class="card-head">
			<img src={discordWhite} alt="" width="36" height="27" class="card-mark card-mark-wide" />
			<span class="card-title">Join us on Discord</span>
		</span>
		<span class="card-text">Talk keyboards with us and the community, on stream and off.</span>
		<span class="card-cta" aria-hidden="true">Join the server →</span>
	</a>
</section>

<section class="section" aria-labelledby="contact-title">
	<h2 id="contact-title">Contact</h2>
	<p>
		Questions, partnerships or anything else:
		<a href="mailto:{CONTACT_EMAIL}" class="link">{CONTACT_EMAIL}</a>
	</p>
</section>
