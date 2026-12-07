<script lang="ts">
	import { onMount } from 'svelte';
	import FacultyPicker from '#lib/components/FacultyPicker.svelte';
	import { universityName } from '#lib/i18n.ts';
	import { readLastDepartment } from '#lib/departments.ts';
	import { departmentUrl } from '#lib/urls.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Birden fazla üniversite varken: son bakılan bölüme kısayol (sadece bu tarayıcıda tutulur)
	let last = $state<{ uni: string; code: string; label: string } | null>(null);
	onMount(() => {
		const l = readLastDepartment();
		const u = l && data.universities.find((x) => x.id === l.uni);
		last = l && u ? { ...l, label: u.shortName } : null;
	});
</script>

<svelte:head>
	<title>{m.site_name()} · {data.single ? universityName(data.single) : m.site_tagline()}</title>
</svelte:head>

{#if data.single}
	<FacultyPicker
		departments={data.departments}
		uni={data.single.id}
		base="/"
		title={m.pick_title()}
	/>
{:else}
	<div class="mb-6">
		<h1 class="text-2xl font-semibold text-brand-900">{m.pick_university_title()}</h1>
		<p class="mt-1 max-w-2xl text-slate-600">{m.pick_university_intro()}</p>
		{#if last}
			<p class="mt-3 text-sm">
				<span class="text-slate-500">{m.last_department()}:</span>
				<a href={departmentUrl(last.uni, last.code)} class="font-medium">{last.label} →</a>
			</p>
		{/if}
	</div>
	<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
		{#each data.universities as u (u.id)}
			<a
				href="/{u.id}"
				class="flex items-center justify-between gap-3 card px-4 py-3 no-underline hover:border-brand-700"
			>
				<span>
					<span class="block font-medium text-slate-900">{universityName(u)}</span>
					<span class="text-xs text-slate-500">{u.shortName}</span>
				</span>
				{#if u.hidden}
					<span class="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800"
						>{m.university_hidden_badge()}</span
					>
				{/if}
			</a>
		{/each}
	</div>
{/if}
