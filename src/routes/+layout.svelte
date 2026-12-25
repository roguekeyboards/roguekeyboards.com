<script lang="ts">
	import './layout.css';
	import Footer from '#lib/Footer.svelte';

	let { children } = $props();
</script>

<div class="page">
	<main id="main" class="content">
		{@render children()}
	</main>
	<Footer />
</div>
