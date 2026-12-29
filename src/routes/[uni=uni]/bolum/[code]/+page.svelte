<script lang="ts">
	import { onMount } from 'svelte';
	import { MIN_REVIEWS_FOR_SUMMARY } from '#lib/constants.ts';
	import RecommendBadge from '#lib/components/RecommendBadge.svelte';
	import { courseName, departmentName, facultyName, instructorName, kindName } from '#lib/i18n.ts';
	import { facultyKey, writeLastDepartment } from '#lib/departments.ts';
	import { page } from '$app/state';
	import { addCourseUrl, courseUrl, facultyUrl, uniUrl } from '#lib/urls.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { matchesQuery } from '#lib/text.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type SortKey = 'code' | 'recommend' | 'reviewCount';

	let query = $state('');
	let yearLevel = $state('');
	let kind = $state('');
	let sortKey = $state<SortKey>('code');
	let sortDesc = $state(false);
	let onlyReviewed = $state(false);

	// Ana sayfada "son baktığın bölüm" kısayolu için bu tarayıcıda hatırlanır. Hesaba yazılmaz.
	onMount(() => writeLastDepartment(uni, data.department.code));

	const uni = $derived(data.university.id);
	// Ders ekleme: giriş yapmamışsa (girişe yönlendirilir) ya da kendi üniversitesiyse
	const canAdd = $derived(!page.data.user || data.canContribute);

	const levels = $derived(
		[...new Set(data.courses.map((c) => c.yearLevel).filter((l): l is number => l !== null))].sort()
	);

	const rows = $derived.by(() => {
		const filtered = data.courses.filter(
			(c) =>
				(!yearLevel || String(c.yearLevel) === yearLevel) &&
				(!kind || c.kind === kind) &&
				(!onlyReviewed || c.reviewCount > 0) &&
				matchesQuery(query, c.code, c.nameTr, c.nameEn, ...c.instructors.map((i) => i.name))
		);
		const dir = sortDesc ? -1 : 1;
		return filtered.sort((a, b) => {
			if (sortKey === 'code') return a.code.localeCompare(b.code, 'tr') * dir;
			const hasA = a.reviewCount >= MIN_REVIEWS_FOR_SUMMARY || sortKey === 'reviewCount';
			const hasB = b.reviewCount >= MIN_REVIEWS_FOR_SUMMARY || sortKey === 'reviewCount';
			// Yeterli değerlendirmesi olmayanlar her zaman sonda
			if (hasA !== hasB) return hasA ? -1 : 1;
			const va = (a[sortKey] as number | null) ?? 0;
			const vb = (b[sortKey] as number | null) ?? 0;
			return (va - vb) * dir || a.code.localeCompare(b.code, 'tr');
		});
	});

	// Sıralama seçimi: kod artan; tavsiye ve değerlendirme sayısı azalan
	let sortChoice = $state<SortKey>('code');
	$effect(() => {
		sortKey = sortChoice;
		sortDesc = sortChoice !== 'code';
	});

	const reviewedCount = $derived(data.courses.filter((c) => c.reviewCount > 0).length);

	/** Koda göre sıralıyken dersler sınıfa göre gruplanır (1. sınıf, 2. sınıf, ..., seçmeli, diğer). */
	type Group = { key: string; label: string; courses: typeof rows };
	const groups = $derived.by((): Group[] => {
		if (sortKey !== 'code') return [{ key: 'all', label: '', courses: rows }];
		const keyOf = (c: (typeof rows)[number]) =>
			c.yearLevel ? `y${c.yearLevel}` : c.kind === 'elective' ? 'elective' : 'other';
		const order = (k: string) =>
			k.startsWith('y') ? Number(k.slice(1)) : k === 'elective' ? 100 : 101;
		const map = new Map<string, typeof rows>();
		for (const c of rows) map.set(keyOf(c), [...(map.get(keyOf(c)) ?? []), c]);
		const keys = [...map.keys()].sort((a, b) => order(a) - order(b));
		// Tek grup varsa başlık gösterilmez (ör. ortak dersler)
		if (keys.length === 1) return [{ key: keys[0], label: '', courses: map.get(keys[0])! }];
		return keys.map((k) => ({
			key: k,
			label: k.startsWith('y')
				? m.year_level({ level: Number(k.slice(1)) })
				: k === 'elective'
					? m.group_electives()
					: m.group_other(),
			courses: map.get(k)!
		}));
	});
</script>

<svelte:head>
	<title>{departmentName(data.department)} · {m.site_name()}</title>
</svelte:head>

<nav class="mb-3 text-sm text-slate-500">
	<a href={uniUrl(uni)}>{m.nav_departments()}</a> /
	<a href={facultyUrl(uni, facultyKey(data.department))}>{facultyName(data.department)}</a>
</nav>

<div class="mb-5 flex flex-wrap items-start justify-between gap-3">
	<div>
		<h1 class="text-xl font-semibold text-brand-900 sm:text-2xl">
			{departmentName(data.department)}
		</h1>
		<p class="mt-1 text-sm text-slate-500">
			{[
				m.course_count({ count: data.courses.length }),
				reviewedCount ? m.dept_reviewed_count({ count: reviewedCount }) : null
			]
				.filter(Boolean)
				.join(' · ')}
		</p>
	</div>
	{#if canAdd}
		<a href={addCourseUrl(uni, data.department.code)} class="btn btn-secondary py-1.5"
			>+ {m.add_course()}</a
		>
	{/if}
</div>

{#if data.courses.length}
	<div class="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
		<label class="sr-only" for="filter-q">{m.filter_search()}</label>
		<input
			id="filter-q"
			type="search"
			bind:value={query}
			placeholder={m.filter_search_placeholder()}
			class="w-full sm:w-auto sm:min-w-64 sm:flex-1"
		/>
		<div class="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
			{#if levels.length > 1}
				<select
					bind:value={yearLevel}
					aria-label={m.filter_year_level()}
					class="w-full min-w-0 sm:w-auto"
				>
					<option value="">{m.all_years()}</option>
					{#each levels as l (l)}
						<option value={String(l)}>{m.year_level({ level: l })}</option>
					{/each}
				</select>
			{/if}
			<select bind:value={kind} aria-label={m.filter_kind()} class="w-full min-w-0 sm:w-auto">
				<option value="">{m.all_kinds()}</option>
				<option value="compulsory">{kindName('compulsory')}</option>
				<option value="elective">{kindName('elective')}</option>
			</select>
			<select bind:value={sortChoice} aria-label={m.sort_label()} class="w-full min-w-0 sm:w-auto">
				<option value="code">{m.sort_code()}</option>
				<option value="recommend">{m.sort_recommend()}</option>
				<option value="reviewCount">{m.sort_reviews()}</option>
			</select>
			{#if reviewedCount}
				<label class="flex items-center gap-2 text-sm text-slate-700 sm:ml-2">
					<input type="checkbox" bind:checked={onlyReviewed} />
					{m.filter_only_reviewed()}
				</label>
			{/if}
		</div>
	</div>
{/if}

<div class="flex flex-col gap-5">
	{#each groups as g (g.key)}
		<section>
			{#if g.label}
				<h2 class="mb-2 text-sm font-semibold text-slate-500">{g.label}</h2>
			{/if}
			<ul class="divide-y divide-slate-100 card">
				{#each g.courses as c (c.id)}
					{@const meta = [
						g.label ? null : c.yearLevel ? m.year_level({ level: c.yearLevel }) : null,
						c.kind === 'elective' && g.key !== 'elective' ? kindName(c.kind) : null,
						c.instructors.map((i) => instructorName(i)).join(', ') || null
					].filter(Boolean)}
					<li>
						<a
							href={courseUrl(uni, c.slug)}
							class="flex items-center gap-3 px-4 py-2.5 text-slate-800 no-underline hover:bg-brand-50/60 hover:no-underline"
						>
							<span class="min-w-0 flex-1">
								<span class="block">
									<span class="text-slate-500 tabular-nums">{c.code}</span>
									<span class="font-medium text-brand-900">{courseName(c)}</span>
								</span>
								{#if meta.length}
									<span class="mt-0.5 block truncate text-xs text-slate-500"
										>{meta.join(' · ')}</span
									>
								{/if}
							</span>
							<span class="flex shrink-0 flex-col items-end gap-0.5 text-right">
								{#if c.reviewCount >= MIN_REVIEWS_FOR_SUMMARY && c.recommend !== null}
									<RecommendBadge value={c.recommend} />
									<span class="text-xs text-slate-500"
										>{m.review_count({ count: c.reviewCount })}</span
									>
								{:else if c.reviewCount}
									<span class="text-xs text-slate-500"
										>{m.review_count({ count: c.reviewCount })}</span
									>
								{/if}
							</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{:else}
		<div class="card px-4 py-10 text-center text-slate-500">
			{#if !data.courses.length}
				<p>{m.department_courses_empty()}</p>
				{#if canAdd}
					<a
						href={addCourseUrl(uni, data.department.code)}
						class="mt-3 btn inline-block btn-primary no-underline">+ {m.add_course()}</a
					>
				{/if}
			{:else}
				{m.no_courses_found()}
			{/if}
		</div>
	{/each}
</div>

{#if canAdd && data.courses.length}
	<p class="mt-6 text-sm text-slate-600">
		{m.suggest_course_question()}
		<a href={addCourseUrl(uni, data.department.code)} class="font-medium">+ {m.add_course()}</a>
	</p>
{/if}
