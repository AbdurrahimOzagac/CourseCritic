<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';

	/** Admin sayfalarında üniversite seçimi (`?uni=`). Seçim değişince sayfa o üniversiteyle yeniden yüklenir. */
	let { value }: { value: string } = $props();

	const list = $derived(
		(page.data.adminUniversities ?? []) as { id: string; shortName: string; hidden: boolean }[]
	);
</script>

<form method="GET" class="mb-4 flex items-center gap-2 text-sm">
	<label for="admin-uni" class="text-slate-600">{m.admin_university()}</label>
	<select
		id="admin-uni"
		name="uni"
		{value}
		onchange={(e) => (e.currentTarget.form as HTMLFormElement).requestSubmit()}
	>
		{#each list as u (u.id)}
			<option value={u.id}
				>{u.shortName}{u.hidden ? ` (${m.university_hidden_badge()})` : ''}</option
			>
		{/each}
	</select>
	<noscript><button class="btn btn-secondary py-1">{m.show()}</button></noscript>
</form>
