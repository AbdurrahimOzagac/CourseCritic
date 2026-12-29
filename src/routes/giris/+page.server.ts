import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { m } from '#lib/paraglide/messages.js';
import { createLoginCode, LOGIN_COOKIE } from '#lib/server/auth.ts';
import { emailDomain, normalizeEmail, parseDomainList } from '#lib/email.ts';
import { activeDomains, listUniversities, universityForDomain } from '#lib/server/universities.ts';
import { sendLoginCode } from '#lib/server/mail.ts';
import { safeRedirectPath } from '#lib/server/redirect.ts';
import { TURNSTILE_FIELD, turnstileSiteKey, verifyTurnstile } from '#lib/server/turnstile.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) redirect(303, safeRedirectPath(url.searchParams.get('r')));
	return {
		// Sadece açık üniversitelerin alan adları (gizli üniversitenin öğrencisi giriş yapamaz)
		domains: activeDomains(await listUniversities(locals.db)),
		r: safeRedirectPath(url.searchParams.get('r')),
		turnstileSiteKey: turnstileSiteKey(locals.env)
	};
};

export const actions: Actions = {
	default: async ({ locals, request, cookies }) => {
		const form = await request.formData();
		const email = normalizeEmail(String(form.get('email') ?? ''));
		const r = safeRedirectPath(String(form.get('r') ?? ''));
		const domain = emailDomain(email);
		const university = domain
			? universityForDomain(await listUniversities(locals.db), domain)
			: null;

		// Admin adresleri alan adı şartından muaftır (ör. Gmail ile yönetim)
		const isAdmin = parseDomainList(locals.env.ADMIN_EMAILS).includes(email);
		if (!isAdmin && !university) {
			// "+etiket" gibi ekler: alan adı doğru olsa da kabul edilmez (bkz. isAllowedEmail)
			const tagged = /[+%]/.test(email.split('@')[0] ?? '');
			return fail(400, { email, error: tagged ? ('tagged' as const) : ('domain' as const) });
		}

		// Kullanım koşulları ve gizlilik bildirimi açıkça kabul edilmeden kod gönderilmez (TBK 21: genel işlem
		// koşulları ancak bildirilip kabul edilirse sözleşmeye girer). Kabul edilen sürüm girişte kaydedilir.
		if (form.get('terms') !== 'on') return fail(400, { email, error: 'terms' as const });

		// Ban burada kontrol edilmez: aksi halde posta kutusunun sahibi olmayan biri, bir adresin banlı olup olmadığını
		// öğrenebilir (ör. silinen bir yorumun yazarını tespit etmek için). Banlı adrese de kod gönderilir; "banlısın"
		// bilgisi sadece kod doğrulandıktan sonra, yani sadece posta kutusunun sahibine gösterilir (verifyLoginCode).
		// Robot doğrulaması: botların sahte adreslerle günlük e-posta kotasını bitirmesini önler
		if (!(await verifyTurnstile(locals.env, form.get(TURNSTILE_FIELD)))) {
			return fail(400, { email, error: 'captcha' as const });
		}

		const remember = form.get('remember') === 'on';
		const result = await createLoginCode(
			locals.db,
			locals.env.AUTH_SECRET,
			email,
			remember,
			university?.id ?? null
		);
		if (!result.ok) return fail(429, { email, error: 'rate_limited' as const });

		const sent = await sendLoginCode(locals.env, {
			to: email,
			code: result.code,
			siteName: m.site_name(),
			subject: m.login_mail_subject({ site: m.site_name() }),
			body: m.login_mail_body()
		});
		if (!sent) return fail(502, { email, error: 'mail_failed' as const });

		cookies.set(LOGIN_COOKIE, JSON.stringify({ id: result.attemptId, r }), {
			path: '/giris',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 15 * 60,
			secure: !dev
		});
		redirect(303, '/giris/dogrula');
	}
};
