<script lang="ts" generics="F extends ChoiceField">
	import { CHOICES, type ChoiceField, type ChoiceValue } from '#lib/constants.ts';
	import { choiceFieldName, choiceName } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';

	/** Tek seçimli isteğe bağlı soru; seçim yoksa alan gönderilmez (cevap yok). */
	let {
		field,
		value = $bindable(),
		vertical = false
	}: {
		field: F;
		value: string;
		/** Uzun seçenekler için alt alta liste */
		vertical?: boolean;
	} = $props();
	const options = $derived(CHOICES[field] as readonly ChoiceValue<F>[]);
</script>

<fieldset class="flex flex-col gap-2">
	<legend class="mb-1 font-medium text-slate-800">{choiceFieldName(field)}</legend>
	{#if vertical}
		<div class="flex flex-col overflow-hidden rounded border border-slate-300">
			{#each options as o (o)}
				<label
					class="flex cursor-pointer items-center gap-3 border-t border-slate-200 px-3 py-2 text-sm first:border-t-0 {value ===
					o
						? 'bg-brand-700 text-white'
						: 'bg-white text-slate-700 hover:bg-brand-50'}"
				>
					<input type="radio" class="accent-white" name={field} value={o} bind:group={value} />
					{choiceName(field, o)}
				</label>
			{/each}
		</div>
	{:else}
		<div class="flex flex-wrap gap-2">
			{#each options as o (o)}
				<label
					class="cursor-pointer rounded border px-3 py-1.5 text-sm {value === o
						? 'border-brand-700 bg-brand-700 text-white'
						: 'border-slate-300 bg-white text-slate-700 hover:bg-brand-50'}"
				>
					<input type="radio" class="sr-only" name={field} value={o} bind:group={value} />
					{choiceName(field, o)}
				</label>
			{/each}
		</div>
	{/if}
	{#if value}
		<button
			type="button"
			class="self-end text-xs text-slate-500 hover:underline"
			onclick={() => (value = '')}>{m.clear_rating()}</button
		>
	{/if}
</fieldset>
