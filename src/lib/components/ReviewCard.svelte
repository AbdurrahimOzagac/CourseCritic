<script lang="ts">
	import { enhance } from '$app/forms';
	import RecommendBadge from '#lib/components/RecommendBadge.svelte';
	import {
		CHOICE_FIELDS,
		CRITERIA,
		CRITERION_GROUPS,
		FACTS,
		NEUTRAL_CRITERIA
	} from '#lib/constants.ts';
	import {
		choiceFieldName,
		choiceName,
		criterionName,
		factAnswerName,
		factName,
		groupName,
		instructorName,
		outcomeName,
		scaleLabel,
		termLabel
	} from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { ReviewRow } from '#lib/server/queries.ts';

	let {
		review,
		courseHref,
		loggedIn,
		canReport = true,
		showInstructor = true
	}: {
		review: ReviewRow;
		/** Dersin adresi (`/hacettepe/ders/bbm101`); hoca bağlantısı aynı üniversitededir. */
		courseHref: string;
		loggedIn: boolean;
		/** Bildirim sadece o üniversitenin öğrencisinden (başka okulun öğrencisine düğme gösterilmez) */
		canReport?: boolean;
		showInstructor?: boolean;
	} = $props();

	const uniBase = $derived(courseHref.split('/ders/')[0]);

	let reporting = $state(false);
	let reported = $state(false);
	let reportProfanity = $state(false);

	// Kartın üstünde küçük rozetler: kaç kez alındığı, sonuç, sınıf ortalaması
	const chips = $derived(
		[
			review.attempts ? m.review_attempts({ count: review.attempts }) : null,
			review.outcome ? outcomeName(review.outcome) : null,
			review.classAverage !== null ? `${m.field_class_average()}: ~${review.classAverage}` : null
		].filter((c): c is string => !!c)
	);

	// Her kartta aynı şablon: bütün sorular gösterilir, boş bırakılanlar "Boş bırakıldı" olarak
	const groups = $derived(
		CRITERION_GROUPS.map((g) => ({ title: groupName(g.id), criteria: g.criteria }))
	);
	const ratedCount = $derived(CRITERIA.filter((c) => review[c] !== null).length);

	const details = $derived([
		...CHOICE_FIELDS.map((f) => {
			const v = review[f];
			let value: string | null = v ? choiceName(f, v) : null;
			// "Diğer" seçildiyse öğrencinin kısa açıklaması
			if (f === 'attendance' && v === 'other' && review.attendanceOther)
				value = `${value}: ${review.attendanceOther}`;
			return { key: f, label: choiceFieldName(f), value };
		}),
		...FACTS.map((f) => {
			const v = review[f];
			return {
				key: f,
				label: factName(f),
				// "Bilmiyorum" (eski kayıtlarda curve = 'unknown') da boş sayılır
				value: v === 'yes' || v === 'no' ? factAnswerName(v) : null
			};
		})
	]);
	const answeredCount = $derived(details.filter((d) => d.value !== null).length);
</script>

<article class="overflow-hidden card">
	<div class="p-4 sm:p-5">
		<header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
			<!-- Yazar: herkes için aynı simge ve "Anonim öğrenci"; kim olduğu gösterilmez -->
			<div class="flex items-center gap-2.5">
				<span
					class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-500"
					aria-hidden="true"
					><svg viewBox="0 0 24 24" class="h-5 w-5" fill="currentColor"
						><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5z" /></svg
					></span
				>
				<span class="text-sm font-medium text-slate-600">{m.anonymous_student()}</span>
				{#if review.edited}<span class="text-xs text-slate-400">· {m.review_edited()}</span>{/if}
				{#if review.recommend !== null}<RecommendBadge value={review.recommend} />{/if}
			</div>
			<!-- Dersin bilgisi: dönem ve öğretim üyesi -->
			<div class="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm">
				<span
					class="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100 ring-inset"
					>{termLabel(review.academicYear, review.term)}</span
				>
				{#if showInstructor}
					<span class="text-slate-500"
						>{m.review_instructor_label()}
						<a href="{uniBase}/hoca/{review.instructor.slug}" class="font-medium text-slate-800"
							>{instructorName(review.instructor)}</a
						></span
					>
				{/if}
			</div>
		</header>

		{#if chips.length}
			<ul class="mt-3 flex flex-wrap gap-1.5">
				{#each chips as chip (chip)}
					<li class="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{chip}</li>
				{/each}
			</ul>
		{/if}

		{#if review.comment}
			<blockquote
				class="mt-3 border-l-4 border-brand-200 pl-4 leading-relaxed whitespace-pre-line text-slate-800"
			>
				{review.comment}
			</blockquote>
		{:else}
			<p class="mt-4 border-l-4 border-slate-100 pl-4 text-sm text-slate-400 italic">
				{m.review_no_comment()}
			</p>
		{/if}

		<!-- Yorum yoksa puanlar açık gelir; yorum varsa tıklayınca açılır -->
		<details class="mt-3 text-sm" open={!review.comment}>
			<summary class="cursor-pointer text-slate-500">
				{m.review_ratings()} ({ratedCount}/{CRITERIA.length})
			</summary>
			<div class="mt-3 grid gap-x-10 gap-y-5 md:grid-cols-2">
				{#each groups as g (g.title)}
					<section>
						<h3 class="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
							{g.title}
						</h3>
						<dl class="flex flex-col gap-3">
							{#each g.criteria as c (c)}
								{@const level = review[c]}
								<div>
									<div class="flex items-baseline justify-between gap-3 text-sm">
										<dt class="text-slate-500">{criterionName(c)}</dt>
										{#if level === null}
											<dd class="text-slate-400 italic">{m.review_left_blank()}</dd>
										{:else}
											<dd class="font-medium text-slate-800">{scaleLabel(c, level)}</dd>
										{/if}
									</div>
									<div class="mt-1 flex gap-0.5" aria-hidden="true">
										{#each [1, 2, 3, 4, 5, 6, 7] as n (n)}
											<span
												class="h-1.5 flex-1 rounded-full {level === null
													? 'bg-slate-100'
													: n > level
														? 'bg-slate-200'
														: NEUTRAL_CRITERIA.includes(c)
															? 'bg-slate-500'
															: 'bg-brand-600'}"
											></span>
										{/each}
									</div>
								</div>
							{/each}
						</dl>
					</section>
				{/each}
			</div>
		</details>

		<details class="mt-2 text-sm">
			<summary class="cursor-pointer text-slate-500">
				{m.review_details()} ({answeredCount}/{details.length})
			</summary>
			<dl class="mt-2 grid gap-x-8 gap-y-1 sm:grid-cols-2">
				{#each details as d (d.key)}
					<div class="flex justify-between gap-3 border-b border-slate-100 py-1">
						<dt class="text-slate-500">{d.label}</dt>
						{#if d.value === null}
							<dd class="text-right text-slate-400 italic">{m.review_left_blank()}</dd>
						{:else}
							<dd class="text-right font-medium text-slate-800">{d.value}</dd>
						{/if}
					</div>
				{/each}
			</dl>
		</details>
	</div>

	<footer
		class="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 px-5 py-2 text-xs"
	>
		{#if review.isMine}
			<a href="{courseHref}/degerlendir?id={review.id}">{m.edit()}</a>
			<form
				method="POST"
				action="?/delete"
				use:enhance={({ cancel }) => {
					if (!confirm(m.review_delete_confirm())) cancel();
				}}
			>
				<input type="hidden" name="reviewId" value={review.id} />
				<button class="text-red-700 hover:underline">{m.delete()}</button>
			</form>
		{:else if review.reportedByMe || reported}
			<span class="text-slate-400">{m.report_done()}</span>
		{:else if !loggedIn}
			<a href="/giris?r={encodeURIComponent(courseHref)}" class="text-slate-500">{m.report()}</a>
		{:else if !canReport}
			<!-- Başka üniversitenin öğrencisi bildiremez -->
		{:else if reporting}
			<form
				method="POST"
				action="?/report"
				class="flex w-full flex-col gap-2"
				use:enhance={() =>
					async ({ result, update }) => {
						if (result.type === 'success') {
							reported = true;
							reporting = false;
						}
						reportProfanity = result.type === 'failure' && result.data?.reportError === 'profanity';
						await update({ reset: false, invalidateAll: false });
					}}
			>
				<input type="hidden" name="reviewId" value={review.id} />
				<label class="text-slate-600" for="reason-{review.id}">{m.report_reason()}</label>
				<textarea id="reason-{review.id}" name="reason" rows="2" maxlength="500" class="w-full"
				></textarea>
				{#if reportProfanity}<p class="text-red-700">{m.error_profanity()}</p>{/if}
				<div class="flex justify-end gap-2">
					<button type="button" class="btn btn-secondary py-1" onclick={() => (reporting = false)}
						>{m.cancel()}</button
					>
					<button class="btn btn-danger py-1">{m.report_submit()}</button>
				</div>
			</form>
		{:else}
			<button
				type="button"
				class="text-slate-500 hover:underline"
				onclick={() => (reporting = true)}>{m.report()}</button
			>
		{/if}
	</footer>
</article>
