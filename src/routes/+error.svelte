<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import wordmarkOnDark from '@roguekeyboards/brand/wordmark-on-dark.svg';

	const title = $derived(page.status === 404 ? 'Page not found' : 'Something went wrong');
</script>

<svelte:head>
	<title>{title} · Rogue Keyboards LLC</title>
</svelte:head>

<header>
	<a href={resolve('/')} class="home-link">
		<img src={wordmarkOnDark} alt="Rogue Keyboards home" width="290" height="106" />
	</a>
</header>

<div>
	<h1 class="page-title">{title}</h1>
	<p class="lede">
		{page.status === 404 ? "There's no page at this address." : page.error?.message}
	</p>
	<p class="lede"><a href={resolve('/')} class="link">Go home</a></p>
</div>
