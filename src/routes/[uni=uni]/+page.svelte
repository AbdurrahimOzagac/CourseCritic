<script lang="ts">
	import FacultyPicker from '#lib/components/FacultyPicker.svelte';
	import { universityName } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{universityName(data.university)} · {m.site_name()}</title>
</svelte:head>

<FacultyPicker
	departments={data.departments}
	uni={data.university.id}
	base="/{data.university.id}"
	title={m.pick_title()}
/>
