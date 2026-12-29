<script lang="ts">
	import { NEUTRAL_CRITERIA, type Criterion } from '#lib/constants.ts';
	import { criterionName, formatAverage, scaleLabel, scaleLabels } from '#lib/i18n.ts';
	import type { CriterionSummary } from '#lib/summary.ts';
	import { m } from '#lib/paraglide/messages.js';

	/** Bir kriterin özeti tek satırda: ad, en sık seviye, ortalama ve 1-7 dağılımı (küçük sütunlar). */
	let { criterion, summary }: { criterion: Criterion; summary: CriterionSummary } = $props();

	const max = $derived(Math.max(1, ...summary.distribution));
	const labels = $derived(scaleLabels(criterion));
	// İyi/kötü yönü olmayan ölçekler (zorluk, iş yükü...) nötr renkte
	const bar = $derived(NEUTRAL_CRITERIA.includes(criterion) ? 'bg-slate-500' : 'bg-brand-600');
</script>

<div class="py-2.5">
	<div class="flex items-baseline justify-between gap-3 text-sm">
		<span class="text-slate-600">{criterionName(criterion)}</span>
		{#if summary.level}
			<span class="text-right">
				<span class="font-semibold text-brand-900">{scaleLabel(criterion, summary.level)}</span>
				<span class="ml-1 text-xs text-slate-400 tabular-nums"
					>{formatAverage(summary.average)}</span
				>
			</span>
		{/if}
	</div>
	<div
		class="mt-1.5 flex h-5 items-end gap-0.5"
		title="{labels[0]} → {labels[6]}"
		aria-hidden="true"
	>
		{#each summary.distribution as count, i (i)}
			<div
				class="flex-1 rounded-sm {count ? bar : 'bg-slate-100'}"
				style="height: {count ? Math.max(20, (count / max) * 100) : 12}%"
				title="{labels[i]}: {count}"
			></div>
		{/each}
	</div>
	<span class="sr-only">{m.review_count({ count: summary.n })}</span>
</div>
