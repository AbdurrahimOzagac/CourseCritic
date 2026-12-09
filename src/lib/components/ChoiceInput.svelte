<script lang="ts" generics="F extends ChoiceField">
	import { CHOICES, type ChoiceField, type ChoiceValue } from '#lib/constants.ts';
	import { choiceFieldName, choiceName } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';

	/** Tek seçimli isteğe bağlı soru; boş değer "cevap yok" demektir. */
	let { field, value = $bindable() }: { field: F; value: string } = $props();
	const options = $derived(CHOICES[field] as readonly ChoiceValue<F>[]);
</script>

<fieldset class="flex flex-col gap-2">
	<legend class="mb-1 font-medium text-slate-800">{choiceFieldName(field)}</legend>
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
	{#if value}
		<button
			type="button"
			class="self-end text-xs text-slate-500 hover:underline"
			onclick={() => (value = '')}>{m.clear_rating()}</button
		>
	{/if}
</fieldset>
