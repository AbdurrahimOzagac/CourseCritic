<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import RecommendBadge from '#lib/components/RecommendBadge.svelte';
	import ScaleSummary from '#lib/components/ScaleSummary.svelte';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import { MIN_REVIEWS_FOR_SUMMARY } from '#lib/constants.ts';
	import { readLastDepartment, type DepartmentLike } from '#lib/departments.ts';
	import { courseName, departmentName } from '#lib/i18n.ts';
	import { courseUrl, departmentUrl } from '#lib/urls.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	/**
	 * Ana sayfa: siteyi tanıtan giriş (büyük arama), nasıl çalıştığı, en çok değerlendirilen dersler ve en altta
	 * gezinme (`children`: fakülte → bölüm ya da üniversite seçimi). Üst bardaki arama bu sayfada gizlenir.
	 */
	let {
		uni,
		universityLabel,
		departments = [],
		summary,
		children
	}: {
		/** Arama bu üniversitede yapılır; null: tüm üniversitelerde */
		uni: string | null;
		universityLabel: string | null;
		departments?: DepartmentLike[];
		summary: {
			reviewCount: number;
			popular: {
				slug: string;
				code: string;
				nameTr: string;
				nameEn: string | null;
				reviewCount: number;
				recommend: number | null;
			}[];
		} | null;
		children: Snippet;
	} = $props();

	const fmt = (n: number) => n.toLocaleString(getLocale() === 'en' ? 'en-US' : 'tr-TR');
	const courseTotal = $derived(departments.reduce((sum, d) => sum + d.courseCount, 0));
	// Değerlendirme sayısı ancak anlamlı bir büyüklüğe ulaşınca gösterilir
	const showReviewCount = $derived((summary?.reviewCount ?? 0) >= 50);

	// Geri gelen kullanıcı için "son baktığın bölüm" kısayolu (sadece bu tarayıcıda tutulur)
	let lastDepartment = $state<(typeof departments)[number] | null>(null);
	onMount(() => {
		const last = readLastDepartment();
		lastDepartment =
			uni && last?.uni === uni ? (departments.find((d) => d.code === last.code) ?? null) : null;
	});

	// Örnek özet kartı (gerçek bir dersin verisi değildir, "Örnek" etiketiyle gösterilir)
	const example = [
		{ criterion: 'difficulty', distribution: [0, 0, 1, 3, 6, 3, 1] },
		{ criterion: 'workload', distribution: [0, 1, 4, 6, 2, 1, 0] },
		{ criterion: 'teachingValue', distribution: [0, 0, 0, 1, 3, 6, 4] }
	] as const;
	const exampleSummary = (distribution: readonly number[]) => {
		const n = distribution.reduce((a, b) => a + b, 0);
		const average = distribution.reduce((a, c, i) => a + c * (i + 1), 0) / n;
		return { n, average, level: Math.round(average), distribution: [...distribution] };
	};

	const isLoggedIn = $derived(Boolean(page.data.user));
</script>

<!-- Giriş -->
<section
	class="relative -mt-2 overflow-hidden rounded-2xl bg-brand-900 px-5 py-9 text-white sm:px-10 sm:py-14"
>
	<!-- hafif arka plan deseni -->
	<div
		class="pointer-events-none absolute inset-0 opacity-60"
		style="background: radial-gradient(60rem 30rem at 110% -20%, rgb(74 106 150 / 0.55), transparent 60%), radial-gradient(40rem 25rem at -10% 120%, rgb(52 82 124 / 0.6), transparent 60%);"
		aria-hidden="true"
	></div>

	<div class="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
		<div>
			<p class="text-sm font-medium text-brand-300">
				{universityLabel ? m.home_eyebrow({ university: universityLabel }) : m.home_eyebrow_all()}
			</p>
			<h1 class="mt-2 text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
				{m.home_title()}
			</h1>
			<p class="mt-4 max-w-2xl text-base text-brand-100 sm:text-lg">{m.home_lead()}</p>

			<div class="mt-7 max-w-2xl text-slate-900">
				<SearchBox {uni} size="lg" id="home-search" />
			</div>

			<div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brand-200">
				{#if departments.length}
					<span>
						{m.home_stats({ departments: fmt(departments.length), courses: fmt(courseTotal) })}
						{#if showReviewCount}· {m.home_stats_reviews({ count: fmt(summary!.reviewCount) })}{/if}
					</span>
				{/if}
				<a href="#bolumler" class="font-medium text-white underline-offset-4 hover:underline"
					>{m.home_browse()} ↓</a
				>
				{#if lastDepartment && uni}
					<a
						href={departmentUrl(uni, lastDepartment.code)}
						class="font-medium text-white underline-offset-4 hover:underline"
						>{m.last_department()}: {departmentName(lastDepartment)} →</a
					>
				{/if}
			</div>

			<ul class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-brand-100 sm:mt-7">
				{#each [m.home_trust_anonymous(), m.home_trust_students(), m.home_trust_no_rating()] as t (t)}
					<li class="flex items-center gap-2">
						<svg class="h-4 w-4 text-emerald-300" viewBox="0 0 20 20" fill="currentColor"
							><path
								fill-rule="evenodd"
								d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z"
								clip-rule="evenodd"
							/></svg
						>
						{t}
					</li>
				{/each}
			</ul>
		</div>

		<!-- Örnek özet: ziyaretçi ne bulacağını görsün (geniş ekranda) -->
		<div
			class="hidden rounded-xl bg-white p-5 text-slate-900 shadow-2xl ring-1 ring-white/10 lg:block"
			aria-hidden="true"
		>
			<div class="flex items-center justify-between gap-3">
				<p class="text-xs font-semibold tracking-wide text-slate-400 uppercase">
					{m.home_example_title()}
				</p>
				<span class="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800"
					>{m.home_example()}</span
				>
			</div>
			<div class="mt-3 flex items-center gap-3">
				<RecommendBadge value={5.8} size="lg" />
			</div>
			<p class="mt-1.5 text-xs text-slate-500">{m.home_example_meta()}</p>
			<div class="mt-2 divide-y divide-slate-100">
				{#each example as e (e.criterion)}
					<ScaleSummary criterion={e.criterion} summary={exampleSummary(e.distribution)} />
				{/each}
			</div>
		</div>
	</div>
</section>

<!-- Nasıl çalışır (giriş yapmış kullanıcı zaten biliyor) -->
{#if !isLoggedIn}
	<section class="mt-10 sm:mt-14">
		<div class="flex items-baseline justify-between gap-4">
			<h2 class="text-xl font-semibold text-brand-900">{m.how_title()}</h2>
			<a href="/hakkinda" class="text-sm">{m.how_more()} →</a>
		</div>
		<ol class="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-4">
			{#each [[m.how_find_title(), m.how_find_text()], [m.how_read_title(), m.how_read_text()], [m.how_write_title(), m.how_write_text()]] as [title, text], i (title)}
				<li class="flex gap-4 card p-4 sm:block sm:p-5">
					<span
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 ring-1 ring-brand-100"
						>{i + 1}</span
					>
					<div>
						<h3 class="mt-1 font-semibold text-brand-900 sm:mt-3">{title}</h3>
						<p class="mt-1 text-sm text-slate-600">{text}</p>
					</div>
				</li>
			{/each}
		</ol>
	</section>
{/if}

<!-- En çok değerlendirilen dersler -->
{#if uni && summary?.popular.length}
	<section class="mt-10 sm:mt-14">
		<h2 class="text-xl font-semibold text-brand-900">{m.popular_title()}</h2>
		<ul class="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
			{#each summary.popular as c (c.slug)}
				<li>
					<a
						href={courseUrl(uni, c.slug)}
						class="flex h-full flex-col justify-between gap-2 card px-4 py-3 no-underline hover:border-brand-700 hover:no-underline"
					>
						<span class="font-medium text-slate-900">
							<span class="text-slate-500">{c.code}</span>
							{courseName(c)}
						</span>
						<span class="flex items-center gap-2 text-xs text-slate-500">
							{#if c.recommend !== null && c.reviewCount >= MIN_REVIEWS_FOR_SUMMARY}
								<RecommendBadge value={c.recommend} />
							{/if}
							{m.review_count({ count: c.reviewCount })}
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<!-- Gezinme -->
<section id="bolumler" class="mt-10 scroll-mt-4 sm:mt-14 sm:scroll-mt-20">
	{@render children()}
</section>
