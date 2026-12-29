<script lang="ts">
	import { courseUrl, uniUrl } from '#lib/urls.ts';
	import { enhance } from '$app/forms';
	import ScaleInput from '#lib/components/ScaleInput.svelte';
	import ChoiceInput from '#lib/components/ChoiceInput.svelte';
	import FactInput from '#lib/components/FactInput.svelte';
	import {
		CHOICE_FIELDS,
		ATTENDANCE_OTHER_MAX_LENGTH,
		COMMENT_MAX_LENGTH,
		CORE_CRITERIA,
		CRITERIA,
		CRITERION_GROUPS,
		FACT_GROUPS,
		FACTS,
		MAX_ATTEMPTS,
		OUTCOMES,
		TERMS,
		type ChoiceField,
		type Criterion,
		type Fact
	} from '#lib/constants.ts';
	import {
		choiceFieldName,
		courseName,
		criterionName,
		factGroupName,
		groupName,
		instructorName,
		outcomeName,
		termName
	} from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { findProfanity } from '#lib/profanity.ts';
	import { foldText, matchesQuery } from '#lib/text.ts';
	import { NEW_INSTRUCTOR } from '#lib/review-form.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Form başlangıç değerleri: sayfa yüklendiğindeki veriden bir kez alınır
	// svelte-ignore state_referenced_locally
	const e = data.existing;
	// svelte-ignore state_referenced_locally
	let instructor = $state(e?.instructor ?? data.preselected);
	let academicYear = $state(e ? String(e.academicYear) : '');
	let term = $state<string>(e?.term ?? '');
	let ratings = $state(
		Object.fromEntries(CRITERIA.map((c) => [c, e?.[c] ?? null])) as Record<Criterion, number | null>
	);
	let choices = $state(
		Object.fromEntries(CHOICE_FIELDS.map((f) => [f, e?.[f] ?? ''])) as Record<ChoiceField, string>
	);
	// Boş = "Bilmiyorum"; eski kayıtlardaki curve = 'unknown' da öyle gösterilir
	let facts = $state(
		Object.fromEntries(
			FACTS.map((f) => [f, e?.[f] === 'yes' || e?.[f] === 'no' ? e[f] : ''])
		) as Record<Fact, string>
	);
	// İsteğe bağlı alanlar state'e bağlanır: bağlanmayan `value={…}` alanları başka bir alana yazınca
	// (ör. yorum) sıfırlanabiliyordu ve girilen sınıf ortalaması sessizce kayboluyordu
	let attendanceOther = $state(e?.attendanceOther ?? '');
	let attempts = $state(e?.attempts ? String(e.attempts) : '');
	let outcome = $state<string>(e?.outcome ?? '');
	let classAverage = $state<number | null>(e?.classAverage ?? null);
	let comment = $state(e?.comment ?? '');
	let submitting = $state(false);

	/** Ana sorular her zaman açık; geri kalanlar "Daha fazla ayrıntı" altında. */
	const coreGroups = CRITERION_GROUPS.map((g) => ({
		id: g.id,
		criteria: g.criteria.filter((c) => CORE_CRITERIA.includes(c))
	}));
	const moreGroups = CRITERION_GROUPS.map((g) => ({
		id: g.id,
		criteria: g.criteria.filter((c) => !CORE_CRITERIA.includes(c))
	})).filter((g) => g.criteria.length);

	// Yeni hoca eklerken listedeki benzer isimler (Türkçe karakterden bağımsız, en fazla 5)
	let newName = $state('');
	const knownInstructors = $derived([...data.courseInstructors, ...data.otherInstructors]);
	const similar = $derived(
		foldText(newName).length >= 2
			? knownInstructors.filter((i) => matchesQuery(newName, i.name)).slice(0, 5)
			: []
	);
	const exactMatch = $derived(similar.some((i) => foldText(i.name) === foldText(newName)));

	// Gönder'e basınca açılan onay penceresi: boş bırakılan isteğe bağlı alanları listeler
	let formEl: HTMLFormElement;
	let dialogEl: HTMLDialogElement;
	let unfilled = $state<string[]>([]);
	let confirmed = false;

	/** Onay penceresinde sadece ana sorular listelenir; ayrıntılar zaten isteğe bağlı. */
	function unfilledFields(data: FormData): string[] {
		const fields: [string, () => string][] = [
			...CORE_CRITERIA.map((c): [string, () => string] => [c, () => criterionName(c)]),
			['deliveryLanguage', () => choiceFieldName('deliveryLanguage')],
			['comment', m.field_comment]
		];
		return fields
			.filter(([name]) => !String(data.get(name) ?? '').trim())
			.map(([, label]) => label());
	}

	// Yorum için yönlendirmeler: tıklanınca metne başlık olarak eklenir
	const commentPrompts = [
		m.comment_prompt_flow(),
		m.comment_prompt_exams(),
		m.comment_prompt_sources(),
		m.comment_prompt_tips(),
		m.comment_prompt_who()
	];
	let commentEl = $state<HTMLTextAreaElement>();
	function cleanComment(text: string): string {
		const empty = new Set(commentPrompts.map((p) => `${p}:`));
		return text
			.split('\n')
			.filter((line) => !empty.has(line.trim()))
			.join('\n')
			.replace(/\n{3,}/g, '\n\n')
			.trim();
	}
	function addPrompt(prompt: string) {
		const sep = comment && !comment.endsWith('\n') ? '\n\n' : comment ? '\n' : '';
		comment = `${comment}${sep}${prompt}: `.slice(0, COMMENT_MAX_LENGTH);
		commentEl?.focus();
		// İmleç sona
		requestAnimationFrame(() => commentEl?.setSelectionRange(comment.length, comment.length));
	}

	const flagged = $derived(comment ? findProfanity(comment) : []);
	const flaggedOther = $derived(
		choices.attendance === 'other' && attendanceOther ? findProfanity(attendanceOther) : []
	);
	const errors = $derived((form?.errors ?? {}) as Record<string, string | undefined>);

	function errorText(code: string | undefined): string | undefined {
		switch (code) {
			case undefined:
				return undefined;
			case 'required':
				return m.error_required();
			case 'profanity':
				return m.error_profanity();
			case 'too_long':
				return m.error_too_long();
			case 'future_term':
				return m.error_future_term();
			case 'empty_review':
				return m.error_empty_review();
			case 'duplicate':
				return m.error_duplicate_review();
			default:
				return m.error_invalid();
		}
	}
</script>

<svelte:head>
	<title>{m.write_review()} · {data.course.code} · {m.site_name()}</title>
</svelte:head>

<nav class="mb-4 text-sm text-slate-500">
	<a href={uniUrl(data.university.id)}>{m.nav_departments()}</a> /
	<a href={courseUrl(data.university.id, data.course.slug)}>{data.course.code}</a>
	/
	{e ? m.edit_review() : m.write_review()}
</nav>

<h1 class="mb-1 text-2xl font-semibold text-brand-900">{e ? m.edit_review() : m.write_review()}</h1>
<p class="mb-6 text-slate-600">{data.course.code} {courseName(data.course)}</p>

<form
	method="POST"
	class="flex max-w-3xl flex-col gap-5"
	bind:this={formEl}
	use:enhance={({ formData, cancel }) => {
		// Eklenip boş bırakılan yönlendirme başlıkları gönderilmez
		comment = cleanComment(comment);
		formData.set('comment', comment);
		if (!confirmed) {
			cancel();
			unfilled = unfilledFields(formData);
			dialogEl.showModal();
			return;
		}
		confirmed = false;
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	}}
>
	{#if e}<input type="hidden" name="id" value={e.id} />{/if}

	<!-- Ne zaman, kimden -->
	<section class="flex flex-col gap-4 card p-5">
		<h2 class="font-semibold text-brand-900">{m.form_when_whom()}</h2>
		<div>
			<label class="label" for="instructor">{m.col_instructor()}</label>
			<select id="instructor" name="instructor" bind:value={instructor} required class="w-full">
				<option value="" disabled>{m.form_select_instructor()}</option>
				<!-- Uzun listenin sonunda kaybolmasın diye en üstte de -->
				<option value={NEW_INSTRUCTOR}>+ {m.form_instructor_not_listed()}</option>
				{#if data.courseInstructors.length}
					<optgroup label={m.form_course_instructors()}>
						{#each data.courseInstructors as i (i.id)}
							<option value={i.id}>{instructorName(i)}</option>
						{/each}
					</optgroup>
				{/if}
				{#if data.otherInstructors.length}
					<optgroup label={m.form_other_instructors()}>
						{#each data.otherInstructors as i (i.id)}
							<option value={i.id}>{instructorName(i)}</option>
						{/each}
					</optgroup>
				{/if}
			</select>
			{#if errorText(errors.instructor)}<p class="mt-1 text-sm text-red-700">
					{errorText(errors.instructor)}
				</p>{/if}
			<!-- Listede olmayan hoca: açıkça görünen düğme -->
			{#if instructor !== NEW_INSTRUCTOR}
				<p class="mt-2 text-sm text-slate-600">
					{m.form_instructor_missing()}
					<button
						type="button"
						class="ml-1 font-medium text-brand-700 underline hover:text-brand-900"
						onclick={() => (instructor = NEW_INSTRUCTOR)}>{m.form_instructor_add_new()}</button
					>
				</p>
			{:else}
				<button
					type="button"
					class="mt-2 text-sm text-slate-600 underline"
					onclick={() => (instructor = '')}>{m.form_instructor_back_to_list()}</button
				>
			{/if}
		</div>

		{#if instructor === NEW_INSTRUCTOR}
			<div class="grid gap-3 rounded border border-amber-200 bg-amber-50 p-3">
				<div>
					<label class="label" for="newInstructorName">{m.form_instructor_name()}</label>
					<input
						id="newInstructorName"
						name="newInstructorName"
						required
						minlength="3"
						maxlength="100"
						autocomplete="off"
						bind:value={newName}
						class="w-full"
					/>
				</div>
				<!-- Yazarken listedeki benzer isimler: çoğu zaman yeni eklemek yerine var olan seçilir -->
				{#if similar.length}
					<div class="rounded border border-amber-300 bg-white p-3 text-sm">
						<p class="mb-2 font-medium text-slate-800">
							{exactMatch ? m.form_instructor_exact() : m.form_instructor_suggestions()}
						</p>
						<ul class="flex flex-col gap-1">
							{#each similar as i (i.id)}
								<li class="flex items-center justify-between gap-3">
									<span>{instructorName(i)}</span>
									<button
										type="button"
										class="btn btn-secondary py-1"
										onclick={() => {
											instructor = i.id;
											newName = '';
										}}>{m.form_instructor_pick()}</button
									>
								</li>
							{/each}
						</ul>
					</div>
				{/if}
				<p class="text-sm text-amber-800 sm:col-span-2">{m.form_new_instructor_note()}</p>
				<!-- Aylık ekleme hakkı: sınır dolunca gönderilmeden önce görünsün -->
				{#if data.instructorAdds.remaining === 0 || errors.newInstructorName === 'limit'}
					<p class="text-sm font-medium text-red-700 sm:col-span-2">
						{m.instructor_adds_exhausted({ limit: data.instructorAdds.limit })}
					</p>
				{:else if data.instructorAdds.warn}
					<p class="text-sm text-slate-600 sm:col-span-2">
						{m.instructor_adds_remaining({
							used: data.instructorAdds.used,
							remaining: data.instructorAdds.remaining
						})}
					</p>
				{/if}
				{#if errors.newInstructorName && errors.newInstructorName !== 'limit'}
					<p class="text-sm text-red-700 sm:col-span-2">
						{errors.newInstructorName === 'invalid'
							? m.error_instructor_name()
							: errorText(errors.newInstructorName)}
					</p>
				{/if}
			</div>
		{/if}

		<div class="grid gap-4 sm:grid-cols-2">
			<div>
				<label class="label" for="academicYear">{m.form_academic_year()}</label>
				<select
					id="academicYear"
					name="academicYear"
					bind:value={academicYear}
					required
					class="w-full"
				>
					<option value="" disabled>{m.form_select()}</option>
					{#each data.years as y (y)}
						<option value={String(y)}>{y}-{y + 1}</option>
					{/each}
				</select>
				{#if errorText(errors.academicYear)}<p class="mt-1 text-sm text-red-700">
						{errorText(errors.academicYear)}
					</p>{/if}
			</div>
			<div>
				<label class="label" for="term">{m.col_term()}</label>
				<select id="term" name="term" bind:value={term} required class="w-full">
					<option value="" disabled>{m.form_select()}</option>
					{#each TERMS as t (t)}
						<option value={t}>{termName(t)}</option>
					{/each}
				</select>
				{#if errorText(errors.term)}<p class="mt-1 text-sm text-red-700">
						{errorText(errors.term)}
					</p>{/if}
			</div>
		</div>
	</section>

	<!-- Adil puanlama için tavsiyeler -->
	<details class="rounded border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
		<summary class="cursor-pointer">
			<span class="font-semibold">{m.advice_title()}:</span>
			{m.advice_short()}
		</summary>
		<ul class="mt-2 list-disc space-y-1 pl-5">
			<li>{m.advice_fair()}</li>
			<li>{m.advice_moderate()}</li>
			<li>{m.advice_course_not_person()}</li>
			<li>{m.advice_skip()}</li>
		</ul>
	</details>

	<!-- Ana sorular: grup başına bir kart -->
	{#each coreGroups as g, gi (g.id)}
		<section class="flex flex-col gap-5 card p-4 sm:p-5">
			<div>
				<h2 class="font-semibold text-brand-900">{groupName(g.id)}</h2>
				{#if gi === 0}<p class="text-sm text-slate-500">{m.form_ratings_hint()}</p>{/if}
			</div>
			{#each g.criteria as c (c)}
				<ScaleInput criterion={c} bind:value={ratings[c]} error={errorText(errors[c])} />
			{/each}
			{#if g.id === 'instructor'}
				<ChoiceInput field="deliveryLanguage" bind:value={choices.deliveryLanguage} />
			{/if}
		</section>
	{/each}

	<!-- Daha fazla ayrıntı: her zaman açık, isteğe bağlı olduğu başlıkta yazar -->
	<section class="card">
		<div class="border-b border-slate-200 p-4 sm:p-5">
			<div class="flex flex-wrap items-center gap-2">
				<h2 class="font-semibold text-brand-900">{m.form_more_details()}</h2>
				<span
					class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 ring-inset"
					>{m.optional_badge()}</span
				>
			</div>
			<p class="mt-1 text-sm text-slate-500">{m.form_more_details_hint()}</p>
		</div>
		<div class="flex flex-col gap-8 p-4 sm:p-5">
			{#each moreGroups as g (g.id)}
				<div class="flex flex-col gap-6">
					<h3 class="font-semibold text-brand-900">{groupName(g.id)}</h3>
					{#each g.criteria as c (c)}
						<ScaleInput criterion={c} bind:value={ratings[c]} error={errorText(errors[c])} />
					{/each}
				</div>
			{/each}

			<!-- Yoklama ve devamın nota etkisi birlikte -->
			<div class="flex flex-col gap-2">
				<ChoiceInput field="attendance" vertical bind:value={choices.attendance} />
				{#if choices.attendance === 'other'}
					<div>
						<label class="label" for="attendanceOther">{m.field_attendance_other()}</label>
						<input
							id="attendanceOther"
							name="attendanceOther"
							maxlength={ATTENDANCE_OTHER_MAX_LENGTH}
							autocomplete="off"
							bind:value={attendanceOther}
							class="w-full"
						/>
						{#if flaggedOther.length}
							<p class="mt-1 text-sm text-red-700">
								{m.profanity_live_warning({ words: flaggedOther.join(', ') })}
							</p>
						{:else if errorText(errors.attendanceOther)}
							<p class="mt-1 text-sm text-red-700">{errorText(errors.attendanceOther)}</p>
						{/if}
					</div>
				{/if}
				<FactInput fact="attendanceGraded" bind:value={facts.attendanceGraded} />
			</div>

			{#each FACT_GROUPS as g (g.id)}
				<div>
					<h3 class="mb-1 font-semibold text-brand-900">{factGroupName(g.id)}</h3>
					{#each g.facts.filter((f) => f !== 'attendanceGraded') as f (f)}
						<FactInput fact={f} bind:value={facts[f]} />
					{/each}
				</div>
			{/each}
		</div>
	</section>

	<!-- Bağlam: değerlendireni anlatır, en isteğe bağlı kısım -->
	<section
		class="flex flex-col gap-6 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-4 sm:p-5"
	>
		<div>
			<div class="flex flex-wrap items-center gap-2">
				<h2 class="font-semibold text-brand-900">{m.form_context()}</h2>
				<span
					class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 ring-inset"
					>{m.optional_badge()}</span
				>
			</div>
			<p class="mt-1 text-sm text-slate-600">{m.form_context_hint()}</p>
			<p class="mt-1 text-xs text-slate-500">{m.form_context_privacy()}</p>
		</div>
		<ChoiceInput field="weeklyHours" bind:value={choices.weeklyHours} />
		<ChoiceInput field="participation" bind:value={choices.participation} />
		<div class="grid gap-4 sm:grid-cols-3">
			<div>
				<label class="label" for="attempts">{m.field_attempts()}</label>
				<select id="attempts" name="attempts" class="w-full" bind:value={attempts}>
					<option value="">–</option>
					{#each Array.from({ length: MAX_ATTEMPTS }, (_, i) => i + 1) as n (n)}
						<option value={String(n)}>{n === MAX_ATTEMPTS ? `${n}+` : n}</option>
					{/each}
				</select>
			</div>
			<div>
				<label class="label" for="outcome">{m.field_outcome()}</label>
				<select id="outcome" name="outcome" class="w-full" bind:value={outcome}>
					<option value="">–</option>
					{#each OUTCOMES as o (o)}
						<option value={o}>{outcomeName(o)}</option>
					{/each}
				</select>
			</div>
			<div>
				<label class="label" for="classAverage">{m.field_class_average()}</label>
				<input
					id="classAverage"
					name="classAverage"
					type="number"
					min="0"
					max="100"
					inputmode="numeric"
					placeholder="0–100"
					class="w-full"
					bind:value={classAverage}
				/>
				<p class="mt-1 text-xs text-slate-500">{m.field_class_average_hint()}</p>
				{#if errorText(errors.classAverage)}<p class="mt-1 text-sm text-red-700">
						{errorText(errors.classAverage)}
					</p>{/if}
			</div>
		</div>
	</section>

	<!-- Yorum: puanlar kadar önemli; formun sonunda ama ayrı ve belirgin -->
	<section class="mt-4 overflow-hidden rounded-xl border-2 border-brand-700 bg-white shadow-sm">
		<div class="flex items-start gap-3 bg-brand-900 px-4 py-4 text-white sm:px-5">
			<svg
				class="mt-0.5 h-6 w-6 shrink-0 text-brand-300"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				aria-hidden="true"
				><path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M7.5 8.25h9m-9 3h6M21 12c0 4.14-4.03 7.5-9 7.5-1.1 0-2.15-.16-3.13-.46L3 21l1.6-4.17A6.9 6.9 0 0 1 3 12c0-4.14 4.03-7.5 9-7.5s9 3.36 9 7.5Z"
				/></svg
			>
			<div>
				<h2 class="text-lg font-semibold"><label for="comment">{m.comment_title()}</label></h2>
				<p class="mt-0.5 text-sm text-brand-100">{m.comment_lead()}</p>
			</div>
		</div>
		<div class="flex flex-col gap-3 p-4 sm:p-5">
			<div class="flex flex-wrap items-center gap-1.5 text-sm">
				<span class="mr-1 text-slate-500">{m.comment_prompts_label()}</span>
				{#each commentPrompts as prompt (prompt)}
					<button
						type="button"
						class="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-brand-500 hover:bg-brand-50"
						onclick={() => addPrompt(prompt)}>+ {prompt}</button
					>
				{/each}
			</div>
			<textarea
				id="comment"
				name="comment"
				rows="8"
				maxlength={COMMENT_MAX_LENGTH}
				bind:value={comment}
				bind:this={commentEl}
				placeholder={m.field_comment_placeholder()}
				class="w-full rounded-lg text-base leading-relaxed"></textarea>
			<div class="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
				<span>
					{#if flagged.length}
						<span class="text-red-700"
							>{m.profanity_live_warning({ words: flagged.join(', ') })}</span
						>
					{:else}
						{m.comment_fair()}
					{/if}
				</span>
				<span class="tabular-nums">{comment.length}/{COMMENT_MAX_LENGTH}</span>
			</div>
			{#if errorText(errors.comment)}<p class="text-sm text-red-700">
					{errorText(errors.comment)}
				</p>{/if}
		</div>
	</section>

	<div class="rounded border border-slate-200 bg-white p-4 text-sm text-slate-600">
		<p class="font-semibold text-slate-800">{m.rules_title()}</p>
		<p class="mt-1">{m.rules_ban_warning()}</p>
		<p class="mt-1">{m.rules_anonymity_note()}</p>
		<p class="mt-1">
			{m.rules_terms()} <a href="/kosullar" target="_blank">{m.nav_terms()}</a>
		</p>
	</div>

	{#if errors.limit}
		<p class="text-sm text-red-700">{m.error_review_limit()}</p>
	{/if}
	{#if errors.ratings}
		<p class="text-sm text-red-700">{errorText(errors.ratings)}</p>
	{/if}
	{#if form?.errors}
		<p class="text-sm text-red-700">{m.error_form()}</p>
	{/if}

	<div class="flex justify-end gap-3">
		<a href={courseUrl(data.university.id, data.course.slug)} class="btn btn-secondary"
			>{m.cancel()}</a
		>
		<button
			class="btn btn-primary"
			disabled={submitting || flagged.length > 0 || flaggedOther.length > 0}
		>
			{e ? m.save() : m.submit_review()}
		</button>
	</div>
</form>

<dialog
	bind:this={dialogEl}
	class="m-auto w-[min(32rem,calc(100vw-2rem))] rounded border border-slate-300 bg-white p-0 shadow-xl backdrop:bg-slate-900/40"
>
	<div class="flex flex-col gap-4 p-5">
		<h2 class="text-lg font-semibold text-brand-900">{m.confirm_title()}</h2>
		{#if unfilled.length}
			<div>
				<p class="text-sm text-slate-700">{m.confirm_unfilled_intro()}</p>
				<ul class="mt-2 list-disc pl-5 text-sm text-slate-700">
					{#each unfilled as label (label)}<li>{label}</li>{/each}
				</ul>
			</div>
		{/if}
		<p class="text-sm text-slate-700">{e ? m.confirm_save() : m.confirm_send()}</p>
		<div class="flex justify-end gap-3">
			<button type="button" class="btn btn-secondary" onclick={() => dialogEl.close()}>
				{m.confirm_back()}
			</button>
			<button
				type="button"
				class="btn btn-primary"
				onclick={() => {
					confirmed = true;
					dialogEl.close();
					formEl.requestSubmit();
				}}>{m.confirm_yes()}</button
			>
		</div>
	</div>
</dialog>
