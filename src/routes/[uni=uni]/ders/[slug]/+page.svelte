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
	import RecommendBadge from '#lib/components/RecommendBadge.svelte';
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

	// Ders bilgisi tek satırda: "3 kredi · 5 AKTS · 2. sınıf · Zorunlu · Türkçe"
	const info = $derived(
		[
			course.credits !== null ? m.credits_short({ count: course.credits }) : null,
			course.ects !== null ? m.ects_short({ count: course.ects }) : null,
			course.yearLevel ? m.year_level({ level: course.yearLevel }) : null,
			course.kind ? kindName(course.kind) : null,
			course.language ? courseLanguageName(course.language) : null
		].filter((v): v is string => !!v)
	);
	const totalReviews = $derived(data.instructors.reduce((a, i) => a + i.reviewCount, 0));
	const recommend = $derived(data.summary.criteria.recommend);
	const s = $derived(data.summary);

	// Özet: sadece en az bir cevabı olan kriterler (boş kriter gösterilmez). Önce ana kriterler; diğerleri
	// "Tüm kriterleri göster" ile açılır.
	let showAllCriteria = $state(false);
	const answered = $derived(
		CRITERION_GROUPS.flatMap((g) => g.criteria).filter((c) => data.summary.criteria[c].n > 0)
	);
	const hiddenCount = $derived(answered.filter((c) => !CORE_CRITERIA.includes(c)).length);
	const summaryGroups = $derived(
		CRITERION_GROUPS.map((g) => ({
			id: g.id,
			criteria: g.criteria.filter(
				(c) => answered.includes(c) && (showAllCriteria || CORE_CRITERIA.includes(c))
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

<nav class="mb-3 text-sm text-slate-500">
	<a href={uniUrl(uni)}>{m.nav_departments()}</a> /
	{#if data.department}
		<a href={departmentUrl(uni, data.department.code)}>{departmentName(data.department)}</a> /
	{/if}
	{course.code}
</nav>

<!-- Başlık: ders adı, tek satır bilgi, genel tavsiye ve değerlendir butonu -->
<section class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
	<div class="max-w-3xl min-w-0">
		<h1 class="text-2xl font-semibold text-brand-900 sm:text-3xl">
			<span class="mr-1 text-slate-400 tabular-nums">{course.code}</span>
			{courseName(course)}
		</h1>
		{#if otherName && otherName !== courseName(course)}
			<div class="mt-0.5 text-slate-500">{otherName}</div>
		{/if}
		{#if info.length}
			<p class="mt-2 text-sm text-slate-600">{info.join(' · ')}</p>
		{/if}
		{#if course.prerequisites}
			<p class="mt-1 text-sm text-slate-600">
				<span class="text-slate-500">{m.field_prerequisites()}:</span>
				{course.prerequisites}
			</p>
		{/if}

		<div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
			{#if !filtered && recommend.average !== null && data.summary.n >= MIN_REVIEWS_FOR_SUMMARY}
				<RecommendBadge value={recommend.average} size="lg" />
			{/if}
			<span class="text-slate-500">
				{totalReviews ? m.review_count({ count: totalReviews }) : m.no_reviews_yet()}
			</span>
		</div>
	</div>

	{#if canReview}
		<a href={reviewHref} class="btn hidden shrink-0 btn-primary sm:inline-flex"
			>{m.write_review()}</a
		>
	{:else}
		<p class="max-w-56 text-sm text-slate-500">
			{m.review_own_university_only({ university: data.university.shortName })}
		</p>
	{/if}
</section>

{#if description || data.equivalents.length}
	<section class="mb-6 max-w-3xl text-sm">
		{#if description}
			<details class="group">
				<summary class="cursor-pointer text-slate-500">{m.course_description()}</summary>
				<p class="mt-2 whitespace-pre-line text-slate-700">{description}</p>
			</details>
		{/if}
		{#if data.equivalents.length}
			<p class="mt-2 text-slate-600">
				{m.equivalent_courses()}:
				{#each data.equivalents as e, idx (e.id)}
					{idx ? ', ' : ''}<a href={courseUrl(uni, e.slug)}>{e.code} {courseName(e)}</a>
				{/each}
			</p>
		{/if}
	</section>
{/if}

<!-- Hocalar: tıklayınca değerlendirmeler o hocaya (ve döneme) göre süzülür -->
<section class="mb-8">
	<h2 class="mb-2 text-sm font-semibold text-slate-500">{m.course_instructors()}</h2>
	{#if data.instructors.length}
		<ul class="divide-y divide-slate-100 card">
			{#each data.instructors as i (i.id)}
				{@const active = i.slug === data.selectedInstructor}
				<li
					class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 {active
						? 'bg-brand-50'
						: ''}"
				>
					<button
						type="button"
						class="text-left font-medium text-brand-800 hover:underline"
						aria-pressed={active}
						onclick={() => applyFilter(active ? '' : i.slug, '')}
					>
						{instructorName(i)}
					</button>
					<span class="text-xs text-slate-500">{m.review_count({ count: i.reviewCount })}</span>
					<span class="flex flex-wrap gap-1 sm:ml-auto">
						{#each i.terms as t (termKey(t.academicYear, t.term))}
							{@const key = termKey(t.academicYear, t.term)}
							<button
								type="button"
								class="rounded border px-1.5 py-0.5 text-xs {active && data.selectedTerm === key
									? 'border-brand-700 bg-brand-700 text-white'
									: 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-300'}"
								onclick={() => applyFilter(i.slug, key)}
							>
								{termLabel(t.academicYear, t.term)}
							</button>
						{/each}
					</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="text-sm text-slate-500">{m.no_instructors_yet()}</p>
	{/if}
</section>

<!-- Özet + filtre -->
<section class="mb-8">
	<div class="mb-3 flex flex-wrap items-center gap-2">
		<h2 class="w-full text-lg font-semibold text-brand-900 sm:mr-auto sm:w-auto">
			{m.course_ratings()}
		</h2>
		{#if data.instructors.length > 1 || data.termOptions.length > 1}
			<select
				aria-label={m.col_instructor()}
				value={data.selectedInstructor}
				onchange={(e) => applyFilter(e.currentTarget.value, '')}
				class="py-1.5"
			>
				<option value="">{m.all_instructors()}</option>
				{#each data.instructors as i (i.id)}
					<option value={i.slug}>{instructorName(i)}</option>
				{/each}
			</select>
			<select
				aria-label={m.col_term()}
				value={data.selectedTerm}
				onchange={(e) => applyFilter(data.selectedInstructor, e.currentTarget.value)}
				class="py-1.5"
			>
				<option value="">{m.all_terms()}</option>
				{#each data.termOptions as t (termKey(t.academicYear, t.term))}
					<option value={termKey(t.academicYear, t.term)}
						>{termLabel(t.academicYear, t.term)}</option
					>
				{/each}
			</select>
		{/if}
		{#if filtered}
			<button
				type="button"
				class="text-sm text-brand-700 hover:underline"
				onclick={() => applyFilter('', '')}>{m.clear_filters()}</button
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

		<div class="gap-4 md:columns-2">
			{#each summaryGroups as g (g.id)}
				<div class="mb-4 break-inside-avoid card px-4 py-2">
					<h3 class="pt-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
						{groupName(g.id)}{g.id === 'instructor' && selected
							? `: ${instructorName(selected)}`
							: ''}
					</h3>
					{#if g.id === 'instructor' && !selected && data.instructors.length > 1}
						<p class="mt-1 text-xs text-slate-500">{m.instructor_criteria_all_hint()}</p>
					{/if}
					<div class="divide-y divide-slate-100">
						{#each g.criteria as c (c)}
							<ScaleSummary criterion={c} summary={data.summary.criteria[c]} />
						{/each}
					</div>
				</div>
			{/each}

			{#if s.classAverage.n || delivery || attendance || answeredFacts.length}
				<div class="mb-4 break-inside-avoid card px-4 py-3 text-sm">
					<h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
						{m.facts_summary_title()}
					</h3>
					<dl>
						{#if s.classAverage.average !== null}
							<div class="flex justify-between gap-3 border-b border-slate-100 py-1.5">
								<dt class="text-slate-600">{m.field_class_average()}</dt>
								<dd class="font-medium">
									~{Math.round(s.classAverage.average)}
									<span class="text-slate-400">({s.classAverage.n})</span>
								</dd>
							</div>
						{/if}
						{#if delivery}
							<div class="flex justify-between gap-3 border-b border-slate-100 py-1.5">
								<dt class="text-slate-600">{m.delivery_summary()}</dt>
								<dd class="text-right font-medium">
									{choiceName('deliveryLanguage', delivery)}
									<span class="text-slate-400">({s.deliveryLanguage[delivery]}/{deliveryN})</span>
								</dd>
							</div>
						{/if}
						{#if attendance}
							<div class="flex justify-between gap-3 border-b border-slate-100 py-1.5">
								<dt class="text-slate-600">{choiceFieldName('attendance')}</dt>
								<dd class="text-right font-medium">
									{choiceName('attendance', attendance)}
									<span class="text-slate-400">({s.attendance[attendance]}/{attendanceN})</span>
								</dd>
							</div>
						{/if}
						{#each answeredFacts as f (f)}
							<div
								class="flex justify-between gap-3 border-b border-slate-100 py-1.5 last:border-0"
							>
								<dt class="text-slate-600">{factName(f)}</dt>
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
		</div>
		{#if hiddenCount}
			<button
				type="button"
				class="text-sm font-medium text-brand-700 hover:underline"
				onclick={() => (showAllCriteria = !showAllCriteria)}
				>{showAllCriteria
					? m.show_fewer_criteria()
					: m.show_all_criteria({ count: hiddenCount })}</button
			>
		{/if}
	{/if}
</section>

<!-- Değerlendirmeler -->
{#if data.reviews.length}
	<section class="pb-20 sm:pb-0">
		<div class="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
			<h2 class="text-lg font-semibold text-brand-900">
				{m.student_reviews()}
				<span class="font-normal text-slate-400">({data.reviews.length})</span>
			</h2>
			<p class="text-sm text-slate-500">{m.reviews_anonymous_note()}</p>
		</div>
		<div class="flex flex-col gap-3">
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
{:else}
	<div class="pb-20 sm:pb-0"></div>
{/if}

{#if canReview}
	<!-- Telefonda değerlendir butonu ekranın altında sabit durur -->
	<div
		class="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur sm:hidden"
	>
		<a href={reviewHref} class="btn w-full btn-primary">{m.write_review()}</a>
	</div>
{/if}
