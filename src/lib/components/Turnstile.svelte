<script lang="ts" module>
	interface TurnstileApi {
		render(el: HTMLElement, options: Record<string, unknown>): string | undefined;
		remove(id: string): void;
	}
	const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
	let loading: Promise<TurnstileApi> | null = null;

	/** Betik bir kez yüklenir; sayfa geçişlerinde tekrar kullanılır. */
	function loadTurnstile(): Promise<TurnstileApi> {
		const w = window as unknown as { turnstile?: TurnstileApi };
		if (w.turnstile) return Promise.resolve(w.turnstile);
		loading ??= new Promise((resolve, reject) => {
			const s = document.createElement('script');
			s.src = SRC;
			s.async = true;
			s.onload = () => (w.turnstile ? resolve(w.turnstile) : reject(new Error('turnstile')));
			s.onerror = () => {
				loading = null;
				reject(new Error('turnstile'));
			};
			document.head.appendChild(s);
		});
		return loading;
	}
</script>

<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	/** Form içine konur; Turnstile kutusu gizli `cf-turnstile-response` alanını kendisi ekler. */
	let { siteKey }: { siteKey: string } = $props();
	let el: HTMLDivElement;
	let failed = $state(false);

	$effect(() => {
		let id: string | undefined;
		let gone = false;
		loadTurnstile().then(
			(ts) => {
				if (!gone) id = ts.render(el, { sitekey: siteKey, language: 'auto', theme: 'light' });
			},
			() => (failed = true)
		);
		return () => {
			gone = true;
			if (id) (window as unknown as { turnstile?: TurnstileApi }).turnstile?.remove(id);
		};
	});
</script>

<div bind:this={el} class="min-h-[65px]"></div>
{#if failed}<p class="text-sm text-red-700">{m.captcha_load_failed()}</p>{/if}
