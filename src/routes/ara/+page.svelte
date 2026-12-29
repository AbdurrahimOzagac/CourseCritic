<script lang="ts">
	import { courseUrl, instructorUrl } from '#lib/urls.ts';
	import { courseName, instructorName } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Birden fazla üniversite görünürken sonuçlarda üniversite kısa adı gösterilir
	const showUni = $derived(data.multiple && !data.university);
</script>

<svelte:head>
	<title>{m.search_title()} · {m.site_name()}</title>
</svelte:head>

<h1 class="mb-6 text-2xl font-semibold text-brand-900">
	{data.q ? m.search_results_for({ q: data.q }) : m.search_title()}
</h1>

{#if data.university && data.multiple}
	<p class="-mt-4 mb-6 text-sm text-slate-600">
		{m.search_scope({ university: data.university.shortName })} ·
		<a href="/ara?q={encodeURIComponent(data.q)}">{m.search_all_universities()}</a>
	</p>
{/if}

{#if !data.q}
	<p class="text-slate-600">{m.search_empty_hint()}</p>
{:else}
	<div class="grid gap-6 {data.courses.length && data.instructors.length ? 'md:grid-cols-2' : ''}">
		{#if data.courses.length || !data.instructors.length}
			<section class="card">
				<h2 class="border-b border-slate-200 px-4 py-3 font-semibold">
					{m.search_courses()} ({data.courses.length})
				</h2>
				<ul class="divide-y divide-slate-100">
					{#each data.courses as c (c.id)}
						<li>
							<a
								href={courseUrl(c.universityId, c.slug)}
								class="block px-4 py-2 hover:bg-brand-50/60"
								><span class="text-slate-500">{c.code}</span>
								{courseName(c)}{#if showUni}<span class="text-xs text-slate-500">
										· {c.universityShort}</span
									>{/if}</a
							>
						</li>
					{:else}
						<li class="px-4 py-3 text-slate-500">{m.search_no_results()}</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if data.instructors.length}
			<section class="card">
				<h2 class="border-b border-slate-200 px-4 py-3 font-semibold">
					{m.search_instructors()} ({data.instructors.length})
				</h2>
				<ul class="divide-y divide-slate-100">
					{#each data.instructors as i (i.id)}
						<li class="px-4 py-2">
							<a href={instructorUrl(i.universityId, i.slug)}>{instructorName(i)}</a>
							{#if showUni}<span class="text-xs text-slate-500"> · {i.universityShort}</span>{/if}
						</li>
					{:else}
						<li class="px-4 py-3 text-slate-500">{m.search_no_results()}</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
{/if}
