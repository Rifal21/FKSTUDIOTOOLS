<script lang="ts">
	import ExternalLink from './ExternalLink.svelte';

	const year = new Date().getFullYear();
</script>

<p class="copy">
	&copy; {year}
	<ExternalLink href="https://fkstudio.id">FKStudio IT Solution</ExternalLink>
</p>

<style>
	.copy {
		margin: 0;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--muted);
	}
	.copy :global(a) {
		display: inline-flex;
		align-items: center;
		min-height: 24px;
		color: var(--link);
		text-decoration: underline;
		text-underline-offset: 0.18em;
	}
</style>
