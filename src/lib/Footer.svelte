<script lang="ts">
	import { resolve } from '$app/paths';

	const year = new Date().getFullYear();
</script>

<footer class="footer">
	<p>© {year} Rogue Keyboards LLC</p>
	<nav aria-label="Footer" class="footer-links">
		<a href={resolve('/(pages)/services')}>Services</a>
		<a href={resolve('/(pages)/privacy')}>Privacy</a>
	</nav>
</footer>
