<script lang="ts">
	import { formatAverage, scaleLabel } from '#lib/i18n.ts';

	/** "Tavsiye" ortalaması için renkli etiket: yüksek yeşil, orta gri, düşük turuncu/kırmızı. */
	let { value, size = 'sm' }: { value: number; size?: 'sm' | 'lg' } = $props();

	const level = $derived(Math.min(7, Math.max(1, Math.round(value))));
	const tone = $derived(
		level >= 6
			? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
			: level === 5
				? 'bg-lime-50 text-lime-800 ring-lime-200'
				: level === 4
					? 'bg-slate-100 text-slate-700 ring-slate-200'
					: level === 3
						? 'bg-amber-50 text-amber-800 ring-amber-200'
						: 'bg-red-50 text-red-800 ring-red-200'
	);
</script>

<span
	class="inline-flex items-baseline gap-1.5 rounded-full whitespace-nowrap ring-1 ring-inset {tone} {size ===
	'lg'
		? 'px-3 py-1 text-base font-semibold'
		: 'px-2 py-0.5 text-xs font-medium'}"
>
	{scaleLabel('recommend', level)}
	<span class="tabular-nums opacity-70">{formatAverage(value)}</span>
</span>
