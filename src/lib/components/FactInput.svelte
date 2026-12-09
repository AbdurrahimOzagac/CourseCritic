<script lang="ts">
	import type { Fact } from '#lib/constants.ts';
	import { factAnswerName, factName } from '#lib/i18n.ts';

	/** Evet / Hayır / Bilmiyorum; "Bilmiyorum" boş değerdir (cevap yok). */
	let { fact, value = $bindable() }: { fact: Fact; value: string } = $props();
	const answers = [
		['yes', 'yes'],
		['no', 'no'],
		['', 'unknown']
	] as const;
</script>

<div
	class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-slate-100 py-2 last:border-b-0"
	role="radiogroup"
	aria-label={factName(fact)}
>
	<span class="text-sm text-slate-800">{factName(fact)}</span>
	<div class="ml-auto flex overflow-hidden rounded border border-slate-300 text-xs">
		{#each answers as [v, label] (label)}
			<label
				class="cursor-pointer border-l border-slate-200 px-2.5 py-1 first:border-l-0 {value === v
					? 'bg-brand-700 text-white'
					: 'bg-white text-slate-700 hover:bg-brand-50'}"
			>
				<input type="radio" class="sr-only" name={fact} value={v} bind:group={value} />
				{factAnswerName(label)}
			</label>
		{/each}
	</div>
</div>
