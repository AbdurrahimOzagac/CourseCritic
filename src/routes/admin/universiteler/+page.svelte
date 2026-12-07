<script lang="ts">
	import { enhance } from '$app/forms';
	import { universityName } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorText = (e: string) =>
		({
			no_domains: m.admin_uni_error_no_domains(),
			no_departments: m.admin_uni_error_no_departments(),
			bad_domain: m.admin_uni_error_bad_domain(),
			domain_taken: m.admin_uni_error_domain_taken(),
			last_active: m.admin_uni_error_last_active(),
			not_found: m.admin_uni_error_not_found()
		})[e] ?? e;
</script>

<p class="mb-6 max-w-3xl text-sm text-slate-600">{m.admin_universities_intro()}</p>

<div class="grid gap-3">
	{#each data.universities as u (u.id)}
		{@const active = u.status === 'active'}
		<section class="card p-4">
			<header class="flex flex-wrap items-center gap-x-3 gap-y-1">
				<h2 class="font-semibold text-brand-900">{universityName(u)}</h2>
				<span
					class="rounded px-2 py-0.5 text-xs {active
						? 'bg-green-100 text-green-800'
						: 'bg-amber-100 text-amber-800'}"
					>{active ? m.admin_uni_active() : m.university_hidden_badge()}</span
				>
				<a href="/{u.id}" class="text-sm">{active ? m.admin_uni_view() : m.admin_uni_preview()} →</a
				>
				<form method="POST" action={active ? '?/hide' : '?/open'} class="ml-auto" use:enhance>
					<input type="hidden" name="id" value={u.id} />
					<button
						class="btn {active ? 'btn-secondary' : 'btn-primary'} py-1"
						onclick={(e) => {
							const msg = active
								? m.admin_uni_hide_confirm({ name: u.shortName })
								: m.admin_uni_open_confirm({ name: u.shortName, domains: u.domains.join(', ') });
							if (!confirm(msg)) e.preventDefault();
						}}>{active ? m.admin_uni_hide() : m.admin_uni_open()}</button
					>
				</form>
			</header>
			<p class="mt-1 text-sm text-slate-500">
				{m.admin_uni_counts({
					departments: u.counts.departments,
					courses: u.counts.courses,
					instructors: u.counts.instructors,
					reviews: u.counts.reviews
				})}
			</p>
			<form
				method="POST"
				action="?/domains"
				class="mt-3 flex flex-wrap items-end gap-2"
				use:enhance
			>
				<input type="hidden" name="id" value={u.id} />
				<div class="min-w-64 flex-1">
					<label class="label" for="domains-{u.id}">{m.admin_uni_domains()}</label>
					<input
						id="domains-{u.id}"
						name="domains"
						value={u.domains.join(', ')}
						class="w-full font-mono text-sm"
						placeholder="ornek.edu.tr, ogr.ornek.edu.tr"
					/>
				</div>
				<button class="btn btn-secondary py-1.5">{m.save()}</button>
			</form>
			{#if form?.id === u.id}
				{#if 'error' in form && form.error}
					<p class="mt-2 text-sm text-red-700">{errorText(form.error)}</p>
				{:else if 'done' in form}
					<p class="mt-2 text-sm text-green-700">{m.admin_uni_saved()}</p>
				{/if}
			{/if}
		</section>
	{/each}
</div>
