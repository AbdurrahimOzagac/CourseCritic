<script lang="ts">
	import type { Criterion } from '#lib/constants.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { criterionHint, criterionName, scaleLabels } from '#lib/i18n.ts';

	let {
		criterion,
		value = $bindable(),
		error
	}: { criterion: Criterion; value: number | null; error?: string } = $props();

	const labels = $derived(scaleLabels(criterion));
</script>

<fieldset>
	<legend class="mb-1.5 flex w-full items-baseline justify-between gap-3">
		<span>
			<span class="font-medium text-slate-800">{criterionName(criterion)}</span>
			<span class="ml-1.5 text-sm text-slate-500">{criterionHint(criterion)}</span>
		</span>
		{#if value}
			<span class="flex shrink-0 items-baseline gap-2 text-sm">
				<!-- Telefonda basamak adları sığmaz; seçilenin adı burada yazar -->
				<span class="font-medium text-brand-700 sm:hidden">{labels[value - 1]}</span>
				<button
					type="button"
					class="text-xs text-slate-500 hover:underline"
					onclick={() => (value = null)}>{m.clear_rating()}</button
				>
			</span>
		{/if}
	</legend>
	<div class="grid grid-cols-7 overflow-hidden rounded border border-slate-300">
		{#each labels as label, i (i)}
			<label
				class="flex cursor-pointer flex-col items-center justify-center gap-0.5 border-l border-slate-200 px-1 py-2 text-center text-[11px] leading-tight first:border-l-0 sm:text-xs
				{value === i + 1 ? 'bg-brand-700 text-white' : 'bg-white text-slate-700 hover:bg-brand-50'}"
			>
				<input type="radio" class="sr-only" name={criterion} value={i + 1} bind:group={value} />
				<span class="font-semibold">{i + 1}</span>
				<span class="hidden sm:block">{label}</span>
			</label>
		{/each}
	</div>
	<!-- Telefonda basamak adları gizli: uçların anlamı altta -->
	<div class="mt-1 flex justify-between text-[11px] text-slate-400 sm:hidden" aria-hidden="true">
		<span>1 · {labels[0]}</span>
		<span>{labels[6]} · 7</span>
	</div>
	{#if error}<p class="mt-1 text-sm text-red-700">{error}</p>{/if}
</fieldset>
