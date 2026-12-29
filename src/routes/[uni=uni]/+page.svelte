<script lang="ts">
	import FacultyPicker from '#lib/components/FacultyPicker.svelte';
	import Home from '#lib/components/Home.svelte';
	import { universityName } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{universityName(data.university)} · {m.site_name()}</title>
	<meta name="description" content={m.home_lead()} />
</svelte:head>

<Home
	uni={data.university.id}
	universityLabel={universityName(data.university)}
	departments={data.departments}
	summary={data.summary}
>
	<FacultyPicker
		departments={data.departments}
		uni={data.university.id}
		base="/{data.university.id}"
	/>
</Home>
