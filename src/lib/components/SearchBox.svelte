<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { courseName } from '#lib/i18n.ts';
	import { courseUrl, instructorUrl } from '#lib/urls.ts';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * Arama kutusu (üst bar ve ana sayfa): yazarken ders ve hoca önerir (klavye ile ↑ ↓ Enter, Esc). JavaScript
	 * yoksa ya da öneri seçilmeden Enter'a basılırsa normal arama sayfasına (/ara) gider.
	 * `size="lg"`: ana sayfadaki büyük kutu ("Ara" butonuyla).
	 */
	let {
		uni,
		initial = '',
		size = 'sm',
		id = 'site-search'
	}: { uni: string | null; initial?: string; size?: 'sm' | 'lg'; id?: string } = $props();
	const lg = $derived(size === 'lg');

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
	<label class="sr-only" for={id}>{m.search_label()}</label>
	<div class="relative">
		<svg
			class="pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400 {lg
				? 'left-3.5 h-5 w-5 sm:left-4'
				: 'left-3 h-4 w-4'}"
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
			{id}
			name="q"
			type="search"
			bind:value={q}
			bind:this={inputEl}
			oninput={schedule}
			onfocus={() => items.length && q.trim().length >= 2 && (open = true)}
			{onkeydown}
			placeholder={lg ? m.search_placeholder_hero() : m.search_placeholder()}
			class="w-full rounded-full {lg
				? 'border-transparent bg-white py-3.5 pr-14 pl-11 text-base shadow-lg focus:border-brand-300 focus:ring-2 focus:ring-brand-300 sm:pr-24 sm:pl-12 sm:text-lg'
				: 'border-slate-300 bg-slate-50 py-2 pl-9 focus:bg-white'}"
			autocomplete="off"
			role="combobox"
			aria-expanded={open}
			aria-controls="{id}-suggestions"
			aria-autocomplete="list"
			aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
		/>
		{#if lg}
			<button
				type="submit"
				class="absolute top-1/2 right-1.5 btn -translate-y-1/2 rounded-full btn-primary px-3 py-2.5 sm:px-5"
				aria-label={m.search_button()}
			>
				<span class="hidden sm:inline">{m.search_button()}</span>
				<svg class="h-5 w-5 sm:hidden" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"
					><path
						fill-rule="evenodd"
						d="M3 10a.75.75 0 0 1 .75-.75h10.64l-4.2-4.2a.75.75 0 1 1 1.06-1.06l5.5 5.5a.75.75 0 0 1 0 1.06l-5.5 5.5a.75.75 0 1 1-1.06-1.06l4.2-4.2H3.75A.75.75 0 0 1 3 10Z"
						clip-rule="evenodd"
					/></svg
				>
			</button>
		{/if}
	</div>

	{#if open}
		<div
			id="{id}-suggestions"
			role="listbox"
			class="absolute inset-x-0 top-full z-30 mt-1 max-h-[70vh] overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 text-left text-sm shadow-lg"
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
					id="{id}-{idx}"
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
					id="{id}-{items.length}"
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
