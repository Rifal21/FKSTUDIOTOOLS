<script lang="ts">
	import NativeJob from './NativeJob.svelte';

	let mode = $state<'lock' | 'unlock'>('lock');
	let password = $state('');
	let confirm = $state('');
	const mismatch = $derived(mode === 'lock' && confirm !== '' && password !== confirm);
</script>

<div class="seg" role="group" aria-label="Mode">
	<button aria-pressed={mode === 'lock'} onclick={() => (mode = 'lock')}>Kunci PDF</button>
	<button aria-pressed={mode === 'unlock'} onclick={() => (mode = 'unlock')}>Buka kunci PDF</button>
</div>

<NativeJob
	engines={['qpdf']}
	command="pdf_protect"
	extensions={['pdf']}
	output="save"
	saveExt="pdf"
	suffix={() => (mode === 'lock' ? '-terkunci' : '-terbuka')}
	options={() => ({ password, mode })}
	canRun={() => password !== '' && (mode === 'unlock' || password === confirm)}
	onDone={() => {
		password = '';
		confirm = '';
	}}
	pickLabel="Pilih file PDF"
	actionLabel={mode === 'lock' ? 'Kunci PDF' : 'Buka kunci PDF'}
	busyLabel={mode === 'lock' ? 'Mengunci…' : 'Membuka kunci…'}
>
	{#snippet controls()}
		<label class="field">
			Kata sandi
			<input
				type="password"
				bind:value={password}
				autocomplete={mode === 'lock' ? 'new-password' : 'current-password'}
			/>
		</label>
		{#if mode === 'lock'}
			<label class="field">
				Ulangi kata sandi
				<input
					type="password"
					bind:value={confirm}
					autocomplete="new-password"
					aria-invalid={mismatch}
					aria-describedby={mismatch ? 'pw-mismatch' : undefined}
				/>
			</label>
			{#if mismatch}<p class="err" id="pw-mismatch">Kedua kata sandi belum sama.</p>{/if}
		{/if}
	{/snippet}
</NativeJob>
<p class="muted">
	{#if mode === 'lock'}
		PDF dienkripsi AES-256 dan hanya bisa dibuka dengan kata sandi ini. Kata sandi tidak disimpan di
		mana pun dan tidak bisa dipulihkan: bila lupa, PDF tidak bisa dibuka lagi.
	{:else}
		Hasilnya salinan PDF tanpa kata sandi. File asli tidak diubah.
	{/if}
</p>

<style>
	.seg {
		margin-bottom: 0.5rem;
	}
</style>
