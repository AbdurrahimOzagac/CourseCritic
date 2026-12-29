<script lang="ts">
	import { enhance } from '$app/forms';
	import Turnstile from '#lib/components/Turnstile.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
	// bind:value: sayfa tam yüklenmeden yazılan adres, yükleme bitince silinmez
	// svelte-ignore state_referenced_locally
	let email = $state(form?.email ?? '');

	const errorText = $derived(
		form?.error === 'terms'
			? m.login_error_terms()
			: form?.error === 'domain'
				? m.login_error_domain({ domains: data.domains.map((d) => '@' + d).join(', ') })
				: form?.error === 'tagged'
					? m.login_error_tagged()
					: form?.error === 'rate_limited'
						? m.login_error_rate_limited()
						: form?.error === 'mail_failed'
							? m.login_error_mail()
							: form?.error === 'captcha'
								? m.captcha_failed()
								: null
	);
</script>

<svelte:head>
	<title>{m.nav_login()} · {m.site_name()}</title>
</svelte:head>

<div class="mx-auto max-w-md">
	<h1 class="mb-2 text-2xl font-semibold text-brand-900">{m.login_title()}</h1>
	<p class="mb-6 text-slate-600">
		{m.login_intro({ domains: data.domains.map((d) => '@' + d).join(', ') })}
	</p>

	<form
		method="POST"
		class="flex flex-col gap-4 card p-5"
		use:enhance={() => {
			submitting = true;
			return async ({ update }) => {
				await update();
				submitting = false;
			};
		}}
	>
		<input type="hidden" name="r" value={data.r} />
		<div>
			<label class="label" for="email">{m.login_email()}</label>
			<input
				id="email"
				name="email"
				type="email"
				required
				autocomplete="email"
				placeholder="ad.soyad@{data.domains[0] ?? 'hacettepe.edu.tr'}"
				bind:value={email}
				class="w-full"
			/>
		</div>
		<label class="flex items-start gap-2 text-sm text-slate-700">
			<input type="checkbox" name="remember" class="mt-0.5" checked />
			<span>
				{m.login_remember()}
				<span class="block text-xs text-slate-500">{m.login_remember_hint()}</span>
			</span>
		</label>
		<label class="flex items-start gap-2 text-sm text-slate-700">
			<input type="checkbox" name="terms" required class="mt-0.5" />
			<span>
				{m.login_terms_before()}<a href="/kosullar" target="_blank" class="underline"
					>{m.nav_terms()}</a
				>{m.login_terms_middle()}<a href="/gizlilik" target="_blank" class="underline"
					>{m.nav_privacy()}</a
				>{m.login_terms_after()}
			</span>
		</label>
		{#if data.turnstileSiteKey}
			<!-- Her gönderimden sonra yeniden kurulur: doğrulama jetonu tek kullanımlık -->
			{#key form}<Turnstile siteKey={data.turnstileSiteKey} />{/key}
		{/if}
		{#if errorText}<p class="text-sm text-red-700">{errorText}</p>{/if}
		<button class="btn btn-primary" disabled={submitting}>{m.login_send_code()}</button>
	</form>

	<div class="mt-6 rounded border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
		<p class="font-semibold">{m.privacy_box_title()}</p>
		<p class="mt-1">{m.privacy_box_body()}</p>
		<a href="/gizlilik" class="mt-2 inline-block">{m.privacy_more()}</a>
	</div>
</div>
