import { dev } from '$app/env';

interface LoginMail {
	to: string;
	code: string;
	siteName: string;
	subject: string;
	body: string;
}

interface Outgoing {
	/** "Ad <adres>" biçimi */
	from: string;
	to: string[];
	subject: string;
	text: string;
	html?: string;
	replyTo?: string | null;
}

/**
 * Resend günlük sınıra ulaşınca (429) bir süre doğrudan Brevo'ya geçilir; her istekte boşuna denenmez.
 * Worker kopyası başına tutulur, kalıcı değildir.
 */
const RESEND_PAUSE_MS = 60 * 60 * 1000;
let resendPausedUntil = 0;

/** Testler için */
export function resetMailState() {
	resendPausedUntil = 0;
}

function parseAddress(from: string): { name?: string; email: string } {
	const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
	return match
		? { ...(match[1] ? { name: match[1] } : {}), email: match[2] }
		: { email: from.trim() };
}

async function viaResend(key: string, mail: Outgoing): Promise<Response> {
	return fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({
			from: mail.from,
			to: mail.to,
			subject: mail.subject,
			text: mail.text,
			...(mail.html ? { html: mail.html } : {}),
			...(mail.replyTo ? { reply_to: mail.replyTo } : {})
		})
	});
}

async function viaBrevo(key: string, mail: Outgoing): Promise<Response> {
	return fetch('https://api.brevo.com/v3/smtp/email', {
		method: 'POST',
		headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
		body: JSON.stringify({
			sender: parseAddress(mail.from),
			to: mail.to.map((email) => ({ email })),
			subject: mail.subject,
			textContent: mail.text,
			...(mail.html ? { htmlContent: mail.html } : {}),
			...(mail.replyTo ? { replyTo: { email: mail.replyTo } } : {})
		})
	});
}

/**
 * Önce Resend, olmazsa Brevo. Adresler ve içerik loglanmaz; sadece sağlayıcı adı ve durum kodu yazılır.
 */
async function deliver(env: Env, mail: Outgoing): Promise<boolean> {
	if (env.RESEND_API_KEY && Date.now() >= resendPausedUntil) {
		try {
			const res = await viaResend(env.RESEND_API_KEY, mail);
			if (res.ok) return true;
			if (res.status === 429) resendPausedUntil = Date.now() + RESEND_PAUSE_MS;
			console.warn(`[mail] resend ${res.status}`);
		} catch {
			console.warn('[mail] resend unreachable');
		}
	}
	if (env.BREVO_API_KEY) {
		try {
			const res = await viaBrevo(env.BREVO_API_KEY, mail);
			if (res.ok) return true;
			console.warn(`[mail] brevo ${res.status}`);
		} catch {
			console.warn('[mail] brevo unreachable');
		}
	}
	return false;
}

function hasProvider(env: Env): boolean {
	return !!(env.RESEND_API_KEY || env.BREVO_API_KEY);
}

/**
 * Giriş kodunu gönderir. E-posta adresi sadece bu istekte kullanılır, hiçbir yere kaydedilmez.
 * Hiç sağlayıcı anahtarı yoksa (yerel geliştirme) kod konsola yazılır.
 */
export async function sendLoginCode(env: Env, mail: LoginMail): Promise<boolean> {
	if (!hasProvider(env)) {
		if (!dev) return false;
		console.log(`\n[dev] Giriş kodu: ${mail.code}\n`);
		return true;
	}
	return deliver(env, {
		from: env.EMAIL_FROM,
		to: [mail.to],
		subject: mail.subject,
		text: `${mail.body}\n\n${mail.code}\n\n${mail.siteName}`,
		html: `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#1e293b">
<p>${mail.body.replace(/\n/g, '<br>')}</p>
<p style="font-size:28px;letter-spacing:6px;font-weight:600;color:#1e3a5f">${mail.code}</p>
<p style="color:#64748b;font-size:13px">${mail.siteName}</p></div>`
	});
}

export interface FeedbackMail {
	to: string[];
	subject: string;
	text: string;
	/** Gönderen cevap istediyse yazdığı adres (sadece bu e-postada kullanılır, saklanmaz) */
	replyTo: string | null;
}

/**
 * Geri bildirimi admin adres(ler)ine iletir. Gönderen site adresidir (FEEDBACK_FROM); admin'in adresi kimseye görünmez.
 * Metin düz yazı olarak gider (HTML yok). Hiç sağlayıcı anahtarı yoksa (yerel geliştirme) konsola yazılır.
 */
export async function sendFeedback(env: Env, mail: FeedbackMail): Promise<boolean> {
	if (!mail.to.length) return false;
	if (!hasProvider(env)) {
		if (!dev) return false;
		console.log(`\n[dev] Geri bildirim: ${mail.subject}\n${mail.text}\n`);
		return true;
	}
	return deliver(env, {
		from: env.FEEDBACK_FROM,
		to: mail.to,
		subject: mail.subject,
		text: mail.text,
		replyTo: mail.replyTo
	});
}

export type ProviderStatus =
	| { state: 'missing' }
	| { state: 'ok'; credits: number | null }
	| { state: 'error'; status: number; code: string | null };

/** Admin paneli için: Brevo anahtarı kabul ediliyor mu, kalan günlük hak ne kadar. Hesap e-postası döndürülmez. */
export async function brevoStatus(env: Env): Promise<ProviderStatus> {
	if (!env.BREVO_API_KEY) return { state: 'missing' };
	try {
		const res = await fetch('https://api.brevo.com/v3/account', {
			headers: { 'api-key': env.BREVO_API_KEY, Accept: 'application/json' }
		});
		const body = (await res.json().catch(() => null)) as {
			code?: string;
			plan?: { credits?: number }[];
		} | null;
		if (!res.ok) return { state: 'error', status: res.status, code: body?.code ?? null };
		const credits = body?.plan?.find((p) => typeof p.credits === 'number')?.credits ?? null;
		return { state: 'ok', credits };
	} catch {
		return { state: 'error', status: 0, code: 'unreachable' };
	}
}

/** Admin paneli için: Resend'i atlayıp doğrudan Brevo ile deneme e-postası gönderir. */
export async function sendBrevoTest(env: Env, to: string[]): Promise<number> {
	if (!env.BREVO_API_KEY || !to.length) return 0;
	try {
		const res = await viaBrevo(env.BREVO_API_KEY, {
			from: env.EMAIL_FROM,
			to,
			subject: 'DersSeç: Brevo deneme e-postası',
			text: 'Bu e-posta admin panelinden Brevo yedeğini denemek için gönderildi.'
		});
		return res.status;
	} catch {
		return 0;
	}
}
