<script lang="ts">
	import { enhance } from '$app/forms';
	import { courseUrl } from '#lib/urls.ts';
	import { courseName, termLabel } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.nav_account()} · {m.site_name()}</title>
</svelte:head>

<div class="mb-6 flex flex-wrap items-center justify-between gap-4">
	<h1 class="text-xl font-semibold text-brand-900 sm:text-2xl">{m.nav_account()}</h1>
	<form method="POST" action="/cikis">
		<button class="btn btn-secondary py-1.5">{m.logout()}</button>
	</form>
</div>

<p class="mb-6 max-w-2xl text-sm text-slate-600">{m.account_privacy_note()}</p>

<h2 class="mb-3 text-lg font-semibold text-brand-900">{m.my_reviews()}</h2>
{#if data.reviews.length}
	<ul class="mb-10 divide-y divide-slate-100 card">
		{#each data.reviews as r (r.id)}
			<li class="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
				<div class="min-w-0 flex-1">
					<a href={courseUrl(r.universityId, r.courseSlug)} class="font-medium">
						<span class="text-slate-500">{r.courseCode}</span>
						{courseName({ nameTr: r.courseNameTr, nameEn: r.courseNameEn })}
					</a>
					<p class="mt-0.5 text-xs text-slate-500">
						{r.instructorName} · {termLabel(r.academicYear, r.term)} ·
						{#if r.status === 'hidden'}
							<span class="text-red-700">{m.status_hidden()}</span>
						{:else}
							<span class="text-green-700">{m.status_published()}</span>
						{/if}
					</p>
				</div>
				<div class="flex items-center gap-3 text-sm">
					<a href="{courseUrl(r.universityId, r.courseSlug, 'degerlendir')}?id={r.id}">{m.edit()}</a
					>
					<form
						method="POST"
						action="?/deleteReview"
						use:enhance={({ cancel }) => {
							if (!confirm(m.review_delete_confirm())) cancel();
						}}
					>
						<input type="hidden" name="reviewId" value={r.id} />
						<button class="text-red-700 hover:underline">{m.delete()}</button>
					</form>
				</div>
			</li>
		{/each}
	</ul>
{:else}
	<div class="mb-10 card px-4 py-8 text-center text-slate-500">
		<p>{m.my_reviews_empty()}</p>
		<a href="/" class="mt-3 btn inline-flex btn-primary">{m.find_course_to_review()}</a>
	</div>
{/if}

<details class="card p-4">
	<summary class="cursor-pointer text-sm font-medium text-red-700">{m.delete_account()}</summary>
	<p class="mt-3 text-sm text-slate-600">{m.delete_account_body()}</p>
	<form method="POST" action="?/deleteAccount" class="mt-3">
		<button
			class="btn btn-danger"
			onclick={(e) => !confirm(m.delete_account_confirm()) && e.preventDefault()}
		>
			{m.delete_account()}
		</button>
	</form>
</details>
