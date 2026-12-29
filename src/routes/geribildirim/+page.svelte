<script lang="ts">
	import { enhance } from '$app/forms';
	import { FEEDBACK_KINDS, FEEDBACK_MAX_LENGTH } from '#lib/constants.ts';
	import Turnstile from '#lib/components/Turnstile.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { findProfanity } from '#lib/profanity.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	let page = $state(data.page);
	let kind = $state('');
	let message = $state('');
	let replyTo = $state('');
	let sending = $state(false);

	const errors = $derived(
		(form && 'errors' in form ? form.errors : {}) as Record<string, string | undefined>
	);
	const flagged = $derived(message ? findProfanity(message) : []);
	const kindLabels: Record<(typeof FEEDBACK_KINDS)[number], () => string> = {
		bug: m.feedback_kind_bug,
		content: m.feedback_kind_content,
		suggestion: m.feedback_kind_suggestion,
		other: m.feedback_kind_other
	};

	function errorText(code: string | undefined): string | undefined {
		switch (code) {
			case undefined:
				return undefined;
			case 'required':
				return m.error_required();
			case 'too_short':
				return m.feedback_error_too_short();
			case 'too_long':
				return m.error_too_long();
			case 'profanity':
				return m.error_profanity();
			case 'limit':
				return m.feedback_error_limit();
			case 'expired':
				return m.feedback_error_expired();
			case 'mail':
				return m.feedback_error_mail();
			case 'captcha':
				return m.captcha_failed();
			default:
				return m.error_invalid();
		}
	}
</script>

<svelte:head><title>{m.nav_feedback()} · {m.site_name()}</title></svelte:head>

<div class="max-w-2xl">
	<h1 class="mb-2 text-2xl font-semibold text-brand-900">{m.nav_feedback()}</h1>
	<p class="mb-6 text-slate-600">{m.feedback_intro()}</p>

	{#if form && 'sent' in form && form.sent}
		<div class="card p-6">
			<p class="text-green-800">{m.feedback_thanks()}</p>
			<a href="/" class="mt-3 inline-block">{m.nav_home()}</a>
		</div>
	{:else}
		<form
			method="POST"
			class="flex flex-col gap-5 card p-5"
			use:enhance={() => {
				sending = true;
				return async ({ update }) => {
					await update({ reset: false });
					sending = false;
				};
			}}
		>
			<input type="hidden" name="t" value={data.token} />
			<!-- Robot tuzağı: ekranda görünmez -->
			<div class="absolute -left-[9999px]" aria-hidden="true">
				<label>Web sitesi <input name="website" tabindex="-1" autocomplete="off" /></label>
			</div>

			<fieldset>
				<legend class="label">{m.feedback_kind()}</legend>
				<div class="flex flex-col gap-1.5">
					{#each FEEDBACK_KINDS as k (k)}
						<label class="flex items-center gap-2 text-sm">
							<input type="radio" name="kind" value={k} bind:group={kind} required />
							{kindLabels[k]()}
						</label>
					{/each}
				</div>
				{#if errorText(errors.kind)}<p class="mt-1 text-sm text-red-700">
						{errorText(errors.kind)}
					</p>{/if}
			</fieldset>

			{#if kind === 'content'}
				<p class="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
					{m.feedback_content_hint()}
				</p>
			{/if}

			<div>
				<label class="label" for="message">{m.feedback_message()}</label>
				<textarea
					id="message"
					name="message"
					rows="7"
					required
					minlength="10"
					maxlength={FEEDBACK_MAX_LENGTH}
					bind:value={message}
					class="w-full"></textarea>
				<div class="mt-1 flex justify-between text-xs text-slate-500">
					<span>
						{#if flagged.length}
							<span class="text-red-700"
								>{m.profanity_live_warning({ words: flagged.join(', ') })}</span
							>
						{/if}
					</span>
					<span class="tabular-nums">{message.length}/{FEEDBACK_MAX_LENGTH}</span>
				</div>
				{#if errorText(errors.message)}<p class="mt-1 text-sm text-red-700">
						{errorText(errors.message)}
					</p>{/if}
			</div>

			<div>
				<label class="label" for="page">{m.feedback_page()}</label>
				<input id="page" name="page" maxlength="300" bind:value={page} class="w-full" />
			</div>

			<div>
				<label class="label" for="replyTo">{m.feedback_reply()}</label>
				<input
					id="replyTo"
					name="replyTo"
					type="email"
					maxlength="254"
					autocomplete="email"
					bind:value={replyTo}
					class="w-full"
				/>
				<p class="mt-1 text-xs text-slate-500">{m.feedback_reply_note()}</p>
				{#if errorText(errors.replyTo)}<p class="mt-1 text-sm text-red-700">
						{errorText(errors.replyTo)}
					</p>{/if}
			</div>

			<p class="text-xs text-slate-500">{m.feedback_anon_note()}</p>

			{#if data.turnstileSiteKey}
				{#key form}<Turnstile siteKey={data.turnstileSiteKey} />{/key}
			{/if}

			{#if errorText(errors.form)}
				<p class="text-sm text-red-700">{errorText(errors.form)}</p>
			{/if}

			<div class="flex justify-end">
				<button class="btn btn-primary" disabled={sending || flagged.length > 0}
					>{m.feedback_send()}</button
				>
			</div>
		</form>
	{/if}
</div>
