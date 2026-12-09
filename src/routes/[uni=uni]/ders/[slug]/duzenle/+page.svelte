<script lang="ts">
	import { courseUrl, uniUrl } from '#lib/urls.ts';
	import { enhance } from '$app/forms';
	import CourseFieldsForm from '#lib/components/CourseFieldsForm.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.suggest_course_edit()} · {data.fields.code} · {m.site_name()}</title>
</svelte:head>

<nav class="mb-4 text-sm text-slate-500">
	<a href={uniUrl(data.university.id)}>{m.nav_departments()}</a> /
	<a href={courseUrl(data.university.id, data.slug)}>{data.fields.code}</a> / {m.edit()}
</nav>
<h1 class="mb-2 text-2xl font-semibold text-brand-900">
	{data.isAdmin ? m.edit_course() : m.suggest_course_edit()}
</h1>
{#if !data.isAdmin}<p class="mb-6 max-w-2xl text-slate-600">{m.suggest_course_intro()}</p>{/if}

{#if form?.suggested}
	<div class="max-w-3xl card p-6">
		<p class="text-green-800">{m.suggestion_thanks()}</p>
		<a href={courseUrl(data.university.id, data.slug)} class="mt-3 inline-block"
			>{m.back_to_course()}</a
		>
	</div>
{:else}
	<form method="POST" action="?/save" class="flex max-w-3xl flex-col gap-4 card p-5" use:enhance>
		<CourseFieldsForm values={data.fields} departments={data.departments} errors={form?.errors} />
		{#if form?.errors?.limit}
			<p class="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
				{m.suggestion_limit()}
			</p>
		{/if}
		{#if !data.isAdmin}
			<div>
				<label class="label" for="note">{m.suggestion_note()}</label>
				<textarea id="note" name="note" rows="2" maxlength="1000" class="w-full"></textarea>
				{#if form?.errors?.note}<p class="mt-1 text-sm text-red-700">{m.error_profanity()}</p>{/if}
			</div>
		{/if}
		<div class="flex justify-end gap-3">
			<a href={courseUrl(data.university.id, data.slug)} class="btn btn-secondary">{m.cancel()}</a>
			<button class="btn btn-primary">{data.isAdmin ? m.save() : m.send_suggestion()}</button>
		</div>
	</form>
	{#if data.isAdmin}
		<form
			method="POST"
			action="?/delete"
			class="mt-6 flex max-w-3xl items-center justify-between gap-3 card p-4"
			use:enhance={({ cancel }) => {
				if (!confirm(m.delete_course_confirm())) cancel();
			}}
		>
			<p class="text-sm text-slate-600">
				{data.canDelete ? m.delete_course_hint() : m.delete_course_has_reviews()}
			</p>
			<button class="btn btn-secondary text-red-700" disabled={!data.canDelete}
				>{m.delete_course()}</button
			>
		</form>
	{/if}
{/if}
