<script lang="ts">
	import { resolve } from '$app/paths';
	import wordmarkOnDark from '@roguekeyboards/brand/wordmark-on-dark.svg';

	let { children } = $props();
</script>

<header>
	<a href={resolve('/')} class="home-link">
		<img src={wordmarkOnDark} alt="Rogue Keyboards home" width="290" height="106" />
	</a>
</header>

{@render children()}
