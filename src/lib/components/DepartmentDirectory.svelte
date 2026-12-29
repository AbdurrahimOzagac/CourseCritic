<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { departmentName, facultyName } from '#lib/i18n.ts';
	import { groupByFaculty, type DepartmentLike } from '#lib/departments.ts';
	import { foldText } from '#lib/text.ts';
	import { departmentUrl } from '#lib/urls.ts';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * Bölüm dizini: fakülte başlıkları altında tüm bölümler (geniş ekranda sütunlar, telefonda açılır fakülteler) ve
	 * anında süzen arama. `?fakulte=…` ile gelinirse (bölüm sayfasındaki fakülte bağlantısı) o fakülte açılır ve
	 * vurgulanır.
	 */
	let { departments, uni }: { departments: DepartmentLike[]; uni: string } = $props();

	const groups = $derived(groupByFaculty(departments, departmentName, facultyName));
	/** Fakülteler + en sonda bölüm dışı dersler (ortak zorunlu, SEC) */
	const sections = $derived([
		...groups.faculties.map((f) => ({
			key: f.key,
			label: facultyName(f.departments[0]),
			departments: f.departments
		})),
		...(groups.other.length
			? [{ key: 'bolum-disi', label: m.other_courses(), departments: groups.other }]
			: [])
	]);

	let query = $state('');
	const folded = $derived(foldText(query.trim()));
	const visible = $derived(
		folded
			? sections
					.map((s) =>
						foldText(s.label).includes(folded)
							? s
							: {
									...s,
									departments: s.departments.filter((d) =>
										foldText(departmentName(d)).includes(folded)
									)
								}
					)
					.filter((s) => s.departments.length)
			: sections
	);

	const highlighted = $derived(page.url.searchParams.get('fakulte') ?? '');
	// Telefonda açık fakülteler (geniş ekranda hepsi açık)
	let expanded = $state<Record<string, boolean>>({});
	const openByDefault = (key: string) => expanded[key] ?? key === highlighted;
	const isOpen = (key: string) => Boolean(folded) || openByDefault(key);

	onMount(async () => {
		if (!highlighted) return;
		await tick();
		document
			.getElementById(`fakulte-${highlighted}`)
			?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	});

	const count = (n: number) => (n ? m.course_count({ count: n }) : m.no_courses_short());
</script>

<div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
	<div>
		<h2 class="text-xl font-semibold text-brand-900">{m.nav_departments()}</h2>
		<p class="mt-1 text-slate-600">{m.departments_intro()}</p>
	</div>
	<div class="relative sm:w-72">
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
			type="search"
			bind:value={query}
			placeholder={m.department_filter_placeholder()}
			aria-label={m.department_filter_placeholder()}
			class="w-full rounded-full border-slate-300 bg-white py-2 pl-9"
			autocomplete="off"
		/>
	</div>
</div>

<div class="card px-4 sm:px-7 sm:py-6">
	{#if visible.length}
		<div
			class="divide-y divide-slate-100 sm:columns-2 sm:gap-x-10 sm:divide-y-0 lg:columns-3"
			aria-live="polite"
		>
			{#each visible as s (s.key)}
				<section
					id="fakulte-{s.key}"
					class="scroll-mt-4 break-inside-avoid sm:mb-7 sm:scroll-mt-24 {s.key === highlighted
						? 'sm:-mx-3 sm:rounded-lg sm:bg-brand-50 sm:px-3 sm:py-2'
						: ''}"
				>
					<!-- Telefonda açılır başlık -->
					<h3 class="sm:hidden">
						<button
							type="button"
							class="flex w-full items-center justify-between gap-3 py-3.5 text-left"
							aria-expanded={isOpen(s.key)}
							aria-controls="fakulte-list-{s.key}"
							onclick={() => (expanded[s.key] = !openByDefault(s.key))}
						>
							<span class="font-semibold text-slate-900">{s.label}</span>
							<span class="flex shrink-0 items-center gap-2 text-xs text-slate-500">
								{m.department_count({ count: s.departments.length })}
								<svg
									class="h-4 w-4 transition-transform {isOpen(s.key) ? 'rotate-180' : ''}"
									viewBox="0 0 20 20"
									fill="currentColor"
									aria-hidden="true"
									><path
										fill-rule="evenodd"
										d="M5.2 7.7a.75.75 0 0 1 1.06.04L10 11.7l3.74-3.96a.75.75 0 1 1 1.1 1.02l-4.3 4.55a.75.75 0 0 1-1.1 0l-4.3-4.55a.75.75 0 0 1 .06-1.06Z"
										clip-rule="evenodd"
									/></svg
								>
							</span>
						</button>
					</h3>
					<!-- Geniş ekranda düz başlık -->
					<h3
						class="hidden border-b border-slate-200 pb-2 text-sm font-semibold text-slate-900 sm:block"
					>
						{s.label}
					</h3>

					<ul
						id="fakulte-list-{s.key}"
						class="-mx-2 pb-3 sm:mt-1.5 sm:block sm:pb-0 {isOpen(s.key) ? '' : 'hidden'}"
					>
						{#each s.departments as d (d.code)}
							<li>
								<a
									href={departmentUrl(uni, d.code)}
									class="flex items-baseline justify-between gap-3 rounded px-2 py-1.5 text-[15px] text-brand-700 hover:bg-brand-50 hover:no-underline sm:text-sm"
								>
									<span>{departmentName(d)}</span>
									<span
										class="shrink-0 text-xs tabular-nums {d.courseCount
											? 'text-slate-400'
											: 'text-slate-300'}">{count(d.courseCount)}</span
									>
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		</div>
	{:else}
		<p class="py-8 text-center text-slate-500">{m.no_departments_found()}</p>
	{/if}
</div>
