<script lang="ts">
	interface Props {
		text: string;
		label?: string;
	}
	let { text, label = 'Salin' }: Props = $props();

	let state = $state<'idle' | 'ok' | 'fail'>('idle');

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
			state = 'ok';
		} catch {
			state = 'fail';
		}
		setTimeout(() => (state = 'idle'), 1500);
	}
</script>

<button class="btn sm" onclick={copy} disabled={!text} aria-live="polite">
	{state === 'ok' ? 'Tersalin ✓' : state === 'fail' ? 'Gagal menyalin' : label}
</button>
