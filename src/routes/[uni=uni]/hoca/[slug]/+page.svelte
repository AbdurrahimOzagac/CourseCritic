<script lang="ts">
	import { courseUrl, uniUrl } from '#lib/urls.ts';
	import { courseName, instructorName, termLabel } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { termKey } from '#lib/terms.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const name = $derived(instructorName(data.instructor));
</script>

<svelte:head>
	<title>{name} · {m.site_name()}</title>
</svelte:head>

<nav class="mb-3 text-sm text-slate-500">
	<a href={uniUrl(data.university.id)}>{m.nav_departments()}</a> / {m.instructor()}
</nav>

<h1 class="text-2xl font-semibold text-brand-900 sm:text-3xl">{name}</h1>
<p class="mt-1 mb-6 text-sm text-slate-500">{m.instructor_page_note()}</p>

<h2 class="mb-2 text-sm font-semibold text-slate-500">{m.courses_taught()}</h2>
{#if data.courses.length}
	<ul class="divide-y divide-slate-100 card">
		{#each data.courses as c (c.id)}
			<li class="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5">
				<a
					href="{courseUrl(data.university.id, c.slug)}?hoca={data.instructor.slug}"
					class="min-w-0 flex-1 font-medium"
				>
					<span class="text-slate-500">{c.code}</span>
					{courseName(c)}
				</a>
				{#if c.terms.length}
					<span class="flex flex-wrap gap-1">
						{#each c.terms as t (termKey(t.academicYear, t.term))}
							<a
								href="{courseUrl(data.university.id, c.slug)}?hoca={data.instructor
									.slug}&donem={termKey(t.academicYear, t.term)}"
								class="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs text-slate-600 hover:border-brand-300 hover:no-underline"
								>{termLabel(t.academicYear, t.term)}</a
							>
						{/each}
					</span>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="card px-4 py-6 text-center text-slate-500">{m.no_courses_found()}</p>
{/if}
