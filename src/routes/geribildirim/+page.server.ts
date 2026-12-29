import { fail } from '@sveltejs/kit';
import { parseDomainList } from '#lib/email.ts';
import { parseFeedbackForm } from '#lib/feedback-form.ts';
import { hmac } from '#lib/server/crypto.ts';
import { FEEDBACK_LIMITS, useDailySlot } from '#lib/server/limits.ts';
import { sendFeedback } from '#lib/server/mail.ts';
import { TURNSTILE_FIELD, turnstileSiteKey, verifyTurnstile } from '#lib/server/turnstile.ts';
import type { FeedbackKind } from '#lib/constants.ts';
import type { Actions, PageServerLoad } from './$types';

/** Formun açılış zamanı, imzalı: robotların anında gönderdiği formları ve eski formları ayırır (IP tutulmaz). */
const MIN_FILL_MS = 3_000;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

async function formToken(secret: string, ts: number) {
	return `${ts}.${await hmac(secret, `feedback:${ts}`)}`;
}

async function tokenOk(secret: string, token: string, now: number) {
	const ts = Number(token.split('.')[0]);
	if (!Number.isInteger(ts) || token !== (await formToken(secret, ts))) return false;
	return now - ts >= MIN_FILL_MS && now - ts <= MAX_AGE_MS;
}

const KIND_LABELS: Record<FeedbackKind, string> = {
	bug: 'Hata bildirimi',
	content: 'İçerik şikayeti / kaldırma talebi',
	suggestion: 'Öneri',
	other: 'Diğer'
};

export const load: PageServerLoad = async ({ locals, url }) => ({
	token: await formToken(locals.env.AUTH_SECRET, Date.now()),
	page: (url.searchParams.get('sayfa') ?? '').slice(0, 300),
	turnstileSiteKey: turnstileSiteKey(locals.env)
});

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		const form = await request.formData();
		// Gizli tuzak alanı: insanlar görmez, robotlar doldurur. Robota başarılı gibi görünür.
		if (String(form.get('website') ?? '')) return { sent: true };

		const parsed = parseFeedbackForm(form);
		if (!parsed.ok) return fail(400, { errors: parsed.errors });
		const env = locals.env;
		if (!(await tokenOk(env.AUTH_SECRET, String(form.get('t') ?? ''), Date.now()))) {
			return fail(400, { errors: { form: 'expired' as const } });
		}

		if (!(await verifyTurnstile(env, form.get(TURNSTILE_FIELD)))) {
			return fail(400, { errors: { form: 'captcha' as const } });
		}

		// Günlük sınır: bütün site ve giriş yapmış hesap başına (sayaçlar kimseye bağlanmaz)
		const siteOk = await useDailySlot(
			locals.db,
			env.AUTH_SECRET,
			'feedback',
			'site',
			FEEDBACK_LIMITS.site
		);
		const accountOk =
			!locals.user ||
			(await useDailySlot(
				locals.db,
				env.AUTH_SECRET,
				'feedback',
				locals.user.emailHash,
				FEEDBACK_LIMITS.account
			));
		if (!siteOk || !accountOk) return fail(429, { errors: { form: 'limit' as const } });

		const { kind, message, page, replyTo } = parsed.data;
		const pageUrl = page ? (page.startsWith('/') ? `${url.origin}${page}` : page) : '-';
		const sender = locals.user
			? `giriş yapmış kullanıcı${locals.user.universityId ? ` (${locals.user.universityId})` : ''}`
			: 'giriş yapmamış ziyaretçi';
		const firstLine = message.split('\n')[0].replace(/\s+/g, ' ').slice(0, 60);
		const sent = await sendFeedback(env, {
			to: parseDomainList(env.ADMIN_EMAILS),
			subject: `[DersSeç] ${KIND_LABELS[kind]}: ${firstLine}`,
			replyTo,
			text: [
				`Tür: ${KIND_LABELS[kind]}`,
				`Gönderen: ${sender}`,
				`İlgili sayfa: ${pageUrl}`,
				`Cevap adresi: ${replyTo ? 'var (bu e-postayı "Yanıtla" ile cevaplayabilirsin)' : 'yok'}`,
				'',
				message
			].join('\n')
		});
		if (!sent) return fail(502, { errors: { form: 'mail' as const } });
		return { sent: true };
	}
};
