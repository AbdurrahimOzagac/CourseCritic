<script lang="ts">
	import { courseUrl, departmentUrl, uniUrl } from '#lib/urls.ts';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		ATTENDANCE,
		CORE_CRITERIA,
		CRITERION_GROUPS,
		DELIVERY_LANGUAGES,
		FACTS,
		MIN_REVIEWS_FOR_SUMMARY
	} from '#lib/constants.ts';
	import { mostCommon } from '#lib/summary.ts';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import ScaleSummary from '#lib/components/ScaleSummary.svelte';
	import {
		courseDescription,
		choiceFieldName,
		choiceName,
		courseLanguageName,
		courseName,
		factAnswerName,
		factName,
		groupName,
		instructorName,
		kindName,
		termLabel,
		departmentName
	} from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { termKey } from '#lib/terms.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const course = $derived(data.course);
	const description = $derived(courseDescription(course));
	const otherName = $derived(getLocale() === 'en' ? course.nameTr : course.nameEn);
	const selected = $derived(data.instructors.find((i) => i.slug === data.selectedInstructor));
	const filtered = $derived(!!data.selectedInstructor || !!data.selectedTerm);

	function applyFilter(hoca: string, donem: string) {
		const params = new URLSearchParams();
		if (hoca) params.set('hoca', hoca);
		if (donem) params.set('donem', donem);
		const qs = params.toString();
		goto(`${page.url.pathname}${qs ? '?' + qs : ''}`, { reset: false });
	}

	const uni = $derived(data.university.id);
	const reviewHref = $derived(
		`${courseUrl(uni, course.slug, 'degerlendir')}${data.selectedInstructor ? `?hoca=${data.selectedInstructor}` : ''}`
	);
	// Değerlendirme sadece kendi üniversitesinin öğrencisinden (giriş yapmamışsa bağlantı girişe götürür)
	const canReview = $derived(!page.data.user || data.canContribute);

	const info = $derived(
		[
			[m.field_credits(), course.credits],
			[m.field_ects(), course.ects],
			[m.filter_year_level(), course.yearLevel ? m.year_level({ level: course.yearLevel }) : null],
			[m.filter_kind(), course.kind ? kindName(course.kind) : null],
			[m.field_course_language(), course.language ? courseLanguageName(course.language) : null],
			[m.field_prerequisites(), course.prerequisites]
		].filter(([, v]) => v !== null && v !== '') as [string, string | number][]
	);

	// Özet kartları: ana sorular her zaman, diğerleri en az bir cevap varsa
	const summaryGroups = $derived(
		CRITERION_GROUPS.map((g) => ({
			id: g.id,
			criteria: g.criteria.filter(
				(c) => CORE_CRITERIA.includes(c) || data.summary.criteria[c].n > 0
			)
		})).filter((g) => g.criteria.length)
	);

	// "Öğrencilere göre": dersin fiilen işlendiği dil, yoklama ve evet/hayır soruları
	const delivery = $derived(mostCommon(data.summary.deliveryLanguage));
	const deliveryN = $derived(
		DELIVERY_LANGUAGES.reduce((a, k) => a + data.summary.deliveryLanguage[k], 0)
	);
	const deliveryDiffers = $derived(
		!!delivery &&
			(course.language === 'tr' || course.language === 'en') &&
			delivery !== course.language
	);
	const attendance = $derived(mostCommon(data.summary.attendance));
	const attendanceN = $derived(ATTENDANCE.reduce((a, k) => a + data.summary.attendance[k], 0));
	const answeredFacts = $derived(
		FACTS.filter((f) => data.summary.facts[f].yes + data.summary.facts[f].no > 0)
	);
</script>

<svelte:head>
	<title>{course.code} {courseName(course)} · {m.site_name()}</title>
</svelte:head>

<nav class="mb-4 text-sm text-slate-500">
	<a href={uniUrl(uni)}>{m.nav_departments()}</a> /
	{#if data.department}
		<a href={departmentUrl(uni, data.department.code)}>{departmentName(data.department)}</a> /
	{/if}
	{course.code}
</nav>

<section class="mb-8 flex flex-wrap items-start justify-between gap-6">
	<div class="max-w-3xl">
		<div class="text-sm font-medium tracking-wide text-slate-500">{course.code}</div>
		<h1 class="text-3xl font-semibold text-brand-900">{courseName(course)}</h1>
		{#if otherName && otherName !== courseName(course)}
			<div class="mt-1 text-slate-500">{otherName}</div>
		{/if}

		{#if info.length}
			<dl class="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
				{#each info as [label, value] (label)}
					<div>
						<dt class="text-slate-500">{label}</dt>
						<dd class="font-medium">{value}</dd>
					</div>
				{/each}
			</dl>
		{/if}

		{#if description}
			<p class="mt-4 whitespace-pre-line text-slate-700">{description}</p>
		{/if}

		{#if data.equivalents.length}
			<div class="mt-4 rounded border border-brand-200 bg-brand-50 px-3 py-2 text-sm">
				{m.equivalent_courses()}:
				{#each data.equivalents as e, idx (e.id)}
					{idx ? ', ' : ''}<a href={courseUrl(uni, e.slug)}>{e.code} {courseName(e)}</a>
				{/each}
			</div>
		{/if}
		{#if canReview}
			<a
				href={courseUrl(uni, course.slug, 'duzenle')}
				class="mt-3 inline-block text-xs text-slate-500">{m.suggest_course_edit()}</a
			>
		{/if}
	</div>

	{#if canReview}
		<a href={reviewHref} class="btn btn-primary">{m.write_review()}</a>
	{:else}
		<p class="max-w-56 text-sm text-slate-500">
			{m.review_own_university_only({ university: data.university.shortName })}
		</p>
	{/if}
</section>

{#if page.url.searchParams.has('bekliyor')}
	<div class="mb-6 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
		{m.review_saved_pending()}
	</div>
{/if}

<!-- Hocalar -->
<section class="mb-8">
	<h2 class="mb-3 text-lg font-semibold text-brand-900">{m.course_instructors()}</h2>
	<div class="overflow-x-auto card">
		<table class="data-table">
			<thead>
				<tr>
					<th>{m.col_instructor()}</th>
					<th>{m.col_terms()}</th>
					<th class="text-right">{m.col_reviews()}</th>
				</tr>
			</thead>
			<tbody>
				{#each data.instructors as i (i.id)}
					<tr class={i.slug === data.selectedInstructor ? 'bg-brand-50' : ''}>
						<td>
							<button
								type="button"
								class="text-left font-medium text-brand-700 hover:underline"
								onclick={() => applyFilter(i.slug, '')}
							>
								{instructorName(i)}
							</button>
						</td>
						<td>
							<div class="flex flex-wrap gap-1">
								{#each i.terms as t (termKey(t.academicYear, t.term))}
									<button
										type="button"
										class="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs text-slate-600 hover:border-brand-300"
										onclick={() => applyFilter(i.slug, termKey(t.academicYear, t.term))}
									>
										{termLabel(t.academicYear, t.term)}
									</button>
								{:else}
									<span class="text-slate-400">–</span>
								{/each}
							</div>
						</td>
						<td class="text-right tabular-nums">{i.reviewCount}</td>
					</tr>
				{:else}
					<tr><td colspan="3" class="text-slate-500">{m.no_instructors_yet()}</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

<!-- Filtre + özet -->
<section class="mb-8">
	<div class="mb-4 flex flex-wrap items-end gap-3">
		<h2 class="mr-auto text-lg font-semibold text-brand-900">{m.course_ratings()}</h2>
		<div>
			<label class="label" for="f-hoca">{m.col_instructor()}</label>
			<select
				id="f-hoca"
				value={data.selectedInstructor}
				onchange={(e) => applyFilter(e.currentTarget.value, '')}
			>
				<option value="">{m.all()}</option>
				{#each data.instructors as i (i.id)}
					<option value={i.slug}>{instructorName(i)}</option>
				{/each}
			</select>
		</div>
		<div>
			<label class="label" for="f-donem">{m.col_term()}</label>
			<select
				id="f-donem"
				value={data.selectedTerm}
				onchange={(e) => applyFilter(data.selectedInstructor, e.currentTarget.value)}
			>
				<option value="">{m.all()}</option>
				{#each data.termOptions as t (termKey(t.academicYear, t.term))}
					<option value={termKey(t.academicYear, t.term)}
						>{termLabel(t.academicYear, t.term)}</option
					>
				{/each}
			</select>
		</div>
		{#if filtered}
			<button type="button" class="btn btn-secondary" onclick={() => applyFilter('', '')}
				>{m.clear_filters()}</button
			>
		{/if}
	</div>

	{#if data.summary.n === 0}
		<div class="card p-6 text-center text-slate-500">
			{m.no_reviews_yet()}
			{#if canReview}· <a href={reviewHref}>{m.be_first_reviewer()}</a>{/if}
		</div>
	{:else}
		<p class="mb-3 text-sm text-slate-600">
			{m.review_count({ count: data.summary.n })}
			{#if data.summary.n < MIN_REVIEWS_FOR_SUMMARY}
				· <span class="text-amber-700">{m.few_reviews_warning()}</span>
			{/if}
		</p>

		{#each summaryGroups as g (g.id)}
			<h3 class="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
				{groupName(g.id)}{g.id === 'instructor' && selected ? `: ${instructorName(selected)}` : ''}
			</h3>
			{#if g.id === 'instructor' && !selected && data.instructors.length > 1}
				<p class="mb-2 text-xs text-slate-500">{m.instructor_criteria_all_hint()}</p>
			{/if}
			<div class="mb-6 grid gap-3 md:grid-cols-3">
				{#each g.criteria as c (c)}
					<ScaleSummary criterion={c} summary={data.summary.criteria[c]} />
				{/each}
			</div>
		{/each}

		{@const s = data.summary}
		{#if s.classAverage.n || delivery || attendance || answeredFacts.length}
			<div class="mb-6 card p-4 text-sm">
				<h3 class="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
					{m.facts_summary_title()}
				</h3>
				<dl class="grid gap-x-8 gap-y-1 sm:grid-cols-2">
					{#if s.classAverage.average !== null}
						<div class="flex justify-between gap-3 border-b border-slate-100 py-1">
							<dt class="text-slate-500">{m.field_class_average()}</dt>
							<dd class="font-medium">
								~{Math.round(s.classAverage.average)}
								<span class="text-slate-400">({s.classAverage.n})</span>
							</dd>
						</div>
					{/if}
					{#if delivery}
						<div class="flex justify-between gap-3 border-b border-slate-100 py-1">
							<dt class="text-slate-500">{m.delivery_summary()}</dt>
							<dd class="text-right font-medium">
								{choiceName('deliveryLanguage', delivery)}
								<span class="text-slate-400">({s.deliveryLanguage[delivery]}/{deliveryN})</span>
							</dd>
						</div>
					{/if}
					{#if attendance}
						<div class="flex justify-between gap-3 border-b border-slate-100 py-1">
							<dt class="text-slate-500">{choiceFieldName('attendance')}</dt>
							<dd class="text-right font-medium">
								{choiceName('attendance', attendance)}
								<span class="text-slate-400">({s.attendance[attendance]}/{attendanceN})</span>
							</dd>
						</div>
					{/if}
					{#each answeredFacts as f (f)}
						<div class="flex justify-between gap-3 border-b border-slate-100 py-1">
							<dt class="text-slate-500">{factName(f)}</dt>
							<dd class="text-right whitespace-nowrap">
								<span class="font-medium">{factAnswerName('yes')} {s.facts[f].yes}</span>
								<span class="text-slate-400">·</span>
								<span class="font-medium">{factAnswerName('no')} {s.facts[f].no}</span>
							</dd>
						</div>
					{/each}
				</dl>
				{#if deliveryDiffers && course.language}
					<p class="mt-3 rounded bg-amber-50 px-3 py-2 text-amber-900">
						{m.delivery_differs({ official: courseLanguageName(course.language) })}
					</p>
				{/if}
			</div>
		{/if}
	{/if}
</section>

<!-- Değerlendirmeler -->
{#if data.reviews.length}
	<section>
		<div class="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
			<h2 class="text-lg font-semibold text-brand-900">
				{m.reviews()} <span class="font-normal text-slate-400">({data.reviews.length})</span>
			</h2>
			<p class="text-sm text-slate-500">{m.reviews_anonymous_note()}</p>
		</div>
		<div class="flex flex-col gap-4">
			{#each data.reviews as review (review.id)}
				<ReviewCard
					{review}
					courseHref={courseUrl(uni, course.slug)}
					loggedIn={!!page.data.user}
					canReport={canReview}
				/>
			{/each}
		</div>
	</section>
{/if}
