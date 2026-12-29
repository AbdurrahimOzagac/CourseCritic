<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { courseName } from '#lib/i18n.ts';
	import { courseUrl, instructorUrl } from '#lib/urls.ts';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * Üst bardaki arama: yazarken ders ve hoca önerir (klavye ile ↑ ↓ Enter, Esc). JavaScript yoksa ya da öneri
	 * seçilmeden Enter'a basılırsa normal arama sayfasına (/ara) gider.
	 */
	let { uni, initial = '' }: { uni: string | null; initial?: string } = $props();

	interface Course {
		uni: string;
		slug: string;
		code: string;
		nameTr: string;
		nameEn: string | null;
		universityShort: string | null;
	}
	interface Instructor {
		uni: string;
		slug: string;
		name: string;
		universityShort: string | null;
	}
	type Item =
		| { kind: 'course'; href: string; c: Course }
		| { kind: 'instructor'; href: string; i: Instructor };

	// svelte-ignore state_referenced_locally
	let q = $state(initial);
	let items = $state<Item[]>([]);
	let open = $state(false);
	let active = $state(-1);
	let loading = $state(false);
	let lastQuery = '';
	let timer: ReturnType<typeof setTimeout> | undefined;
	let controller: AbortController | undefined;
	let inputEl = $state<HTMLInputElement>();

	// Başka sayfaya geçince kutu o sayfanın aramasını gösterir (arama sayfası dışında boş). İlk yüklemede
	// ('enter') dokunulmaz: sayfa yüklenirken kullanıcının yazdığı metin silinmesin.
	afterNavigate(({ type }) => {
		if (type === 'enter') return;
		q = initial;
		close();
	});

	const searchHref = $derived(
		`/ara?q=${encodeURIComponent(q.trim())}${uni ? `&uni=${encodeURIComponent(uni)}` : ''}`
	);

	function schedule() {
		clearTimeout(timer);
		const query = q.trim();
		if (query.length < 2) {
			items = [];
			open = false;
			lastQuery = '';
			return;
		}
		timer = setTimeout(() => fetchSuggestions(query), 150);
	}

	async function fetchSuggestions(query: string) {
		if (query === lastQuery) {
			open = true;
			return;
		}
		controller?.abort();
		controller = new AbortController();
		loading = true;
		try {
			const params = new URLSearchParams({ q: query });
			if (uni) params.set('uni', uni);
			const res = await fetch(`/ara/oneri?${params}`, { signal: controller.signal });
			if (!res.ok) return;
			const data = (await res.json()) as { courses: Course[]; instructors: Instructor[] };
			lastQuery = query;
			items = [
				...data.courses.map((c) => ({
					kind: 'course' as const,
					href: courseUrl(c.uni, c.slug),
					c
				})),
				...data.instructors.map((i) => ({
					kind: 'instructor' as const,
					href: instructorUrl(i.uni, i.slug),
					i
				}))
			];
			active = -1;
			// Bu arada kutudan çıkıldıysa açılmaz
			open = document.activeElement === inputEl;
		} catch {
			// iptal edilen istek ya da ağ hatası: öneri gösterilmez, Enter yine arama sayfasına gider
		} finally {
			loading = false;
		}
	}

	function close() {
		// Bekleyen öneri isteği de iptal: Enter'a basıp sayfa değiştikten sonra kutu yeniden açılmasın
		clearTimeout(timer);
		controller?.abort();
		open = false;
		active = -1;
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			close();
			return;
		}
		if (!open || !items.length) return;
		// Son satır "tüm sonuçlar" bağlantısı
		const total = items.length + 1;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			active = (active + 1) % total;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			active = (active - 1 + total) % total;
		} else if (e.key === 'Enter' && active >= 0) {
			e.preventDefault();
			go(active < items.length ? items[active].href : searchHref);
		}
	}

	function go(href: string) {
		close();
		(document.activeElement as HTMLElement | null)?.blur();
		goto(href);
	}

	const courseItems = $derived(items.filter((x) => x.kind === 'course'));
	const instructorItems = $derived(items.filter((x) => x.kind === 'instructor'));
</script>

<form
	action="/ara"
	method="get"
	role="search"
	class="relative"
	onsubmit={() => close()}
	onfocusout={(e) => {
		if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close();
	}}
>
	{#if uni}<input type="hidden" name="uni" value={uni} />{/if}
	<label class="sr-only" for="site-search">{m.search_label()}</label>
	<div class="relative">
		<svg
			class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
			viewBox="0 0 20 20"
			fill="currentColor"
			aria-hidden="true"
			><path
				fill-rule="evenodd"
				d="M9 3.5a5.5 5.5 0 1 0 3.47 9.77l3.63 3.63a.75.75 0 1 0 1.06-1.06l-3.63-3.63A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
				clip-rule="evenodd"
			/></svg
		>
		<input
			id="site-search"
			name="q"
			type="search"
			bind:value={q}
			bind:this={inputEl}
			oninput={schedule}
			onfocus={() => items.length && q.trim().length >= 2 && (open = true)}
			{onkeydown}
			placeholder={m.search_placeholder()}
			class="w-full rounded-full border-slate-300 bg-slate-50 py-2 pl-9 focus:bg-white"
			autocomplete="off"
			role="combobox"
			aria-expanded={open}
			aria-controls="search-suggestions"
			aria-autocomplete="list"
			aria-activedescendant={open && active >= 0 ? `sugg-${active}` : undefined}
		/>
	</div>

	{#if open}
		<div
			id="search-suggestions"
			role="listbox"
			class="absolute inset-x-0 top-full z-30 mt-1 max-h-[70vh] overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
		>
			{#if !items.length}
				<p class="px-4 py-3 text-slate-500">
					{loading ? m.search_loading() : m.search_no_results()}
				</p>
			{/if}
			{#if courseItems.length}
				<p class="px-4 pt-2 pb-1 text-xs font-semibold text-slate-400 uppercase">
					{m.search_courses()}
				</p>
			{/if}
			{#each items as item, idx (item.href)}
				{#if idx === courseItems.length && instructorItems.length}
					<p class="px-4 pt-2 pb-1 text-xs font-semibold text-slate-400 uppercase">
						{m.search_instructors()}
					</p>
				{/if}
				<a
					id="sugg-{idx}"
					role="option"
					aria-selected={active === idx}
					href={item.href}
					onclick={(e) => {
						e.preventDefault();
						go(item.href);
					}}
					onmouseenter={() => (active = idx)}
					class="flex items-baseline gap-2 px-4 py-2 text-slate-800 no-underline hover:no-underline {active ===
					idx
						? 'bg-brand-50'
						: ''}"
				>
					{#if item.kind === 'course'}
						<span class="shrink-0 text-slate-500 tabular-nums">{item.c.code}</span>
						<span class="truncate">{courseName(item.c)}</span>
						{#if item.c.universityShort}<span class="ml-auto shrink-0 text-xs text-slate-400"
								>{item.c.universityShort}</span
							>{/if}
					{:else}
						<span class="truncate">{item.i.name}</span>
						{#if item.i.universityShort}<span class="ml-auto shrink-0 text-xs text-slate-400"
								>{item.i.universityShort}</span
							>{/if}
					{/if}
				</a>
			{/each}
			{#if items.length}
				<a
					id="sugg-{items.length}"
					role="option"
					aria-selected={active === items.length}
					href={searchHref}
					onclick={(e) => {
						e.preventDefault();
						go(searchHref);
					}}
					onmouseenter={() => (active = items.length)}
					class="mt-1 block border-t border-slate-100 px-4 py-2 text-brand-700 {active ===
					items.length
						? 'bg-brand-50'
						: ''}">{m.search_see_all({ q: q.trim() })}</a
				>
			{/if}
		</div>
	{/if}
</form>
