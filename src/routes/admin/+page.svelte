<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const c = $derived(data.counts);

	const todo = $derived([
		{ href: '/admin/bildirimler', label: m.admin_reports(), n: c.reported },
		{ href: '/admin/hocalar', label: m.admin_pending_instructors(), n: c.pendingInstructors },
		{ href: '/admin/oneriler', label: m.admin_suggestions(), n: c.suggestions }
	]);
	const stats = $derived([
		[m.stat_courses(), c.courses],
		[m.stat_instructors(), c.instructors],
		[m.stat_reviews(), c.reviews],
		[m.stat_users(), c.users],
		[m.stat_banned(), c.banned]
	] as const);
</script>

<div class="mb-8 grid gap-3 sm:grid-cols-3">
	{#each todo as t (t.href)}
		<a
			href={t.href}
			class="card p-4 hover:no-underline {t.n ? 'border-amber-300 bg-amber-50' : ''}"
		>
			<div class="text-sm text-slate-600">{t.label}</div>
			<div class="text-3xl font-semibold {t.n ? 'text-amber-800' : 'text-slate-400'}">{t.n}</div>
		</a>
	{/each}
</div>
<dl class="grid grid-cols-2 gap-4 card p-4 sm:grid-cols-5">
	{#each stats as [label, n] (label)}
		<div>
			<dt class="text-sm text-slate-500">{label}</dt>
			<dd class="text-xl font-semibold text-brand-800">{n}</dd>
		</div>
	{/each}
</dl>

<section class="mt-8 card p-4">
	<h2 class="font-semibold text-brand-900">{m.admin_mail_title()}</h2>
	<p class="mt-1 text-sm text-slate-600">{m.admin_mail_intro()}</p>
	<p class="mt-3 text-sm">
		<span class="font-medium">Brevo:</span>
		{#if data.brevo.state === 'ok'}
			<span class="text-green-700">{m.admin_mail_ok()}</span>
			{#if data.brevo.credits !== null}
				<span class="text-slate-600"
					>· {m.admin_mail_credits({ n: String(data.brevo.credits) })}</span
				>
			{/if}
		{:else if data.brevo.state === 'missing'}
			<span class="text-slate-500">{m.admin_mail_missing()}</span>
		{:else}
			<span class="text-red-700"
				>{m.admin_mail_error({
					status: String(data.brevo.status),
					code: data.brevo.code ?? '–'
				})}</span
			>
		{/if}
	</p>
	{#if data.brevo.state === 'ok'}
		<form method="POST" action="?/brevoTest" use:enhance class="mt-3 flex items-center gap-3">
			<button class="btn btn-secondary">{m.admin_mail_test()}</button>
			{#if form?.brevoTest !== undefined}
				<span
					class="text-sm {form.brevoTest >= 200 && form.brevoTest < 300
						? 'text-green-700'
						: 'text-red-700'}"
				>
					{form.brevoTest >= 200 && form.brevoTest < 300
						? m.admin_mail_test_sent()
						: m.admin_mail_test_failed({ status: String(form.brevoTest) })}
				</span>
			{/if}
		</form>
	{/if}
</section>
