import { dev } from '$app/env';

interface LoginMail {
	to: string;
	code: string;
	siteName: string;
	subject: string;
	body: string;
}

/**
 * Giriş kodunu gönderir. E-posta adresi sadece bu istekte kullanılır, hiçbir yere kaydedilmez.
 * RESEND_API_KEY yoksa (yerel geliştirme) kod konsola yazılır.
 */
export async function sendLoginCode(env: Env, mail: LoginMail): Promise<boolean> {
	if (!env.RESEND_API_KEY) {
		if (!dev) return false;
		console.log(`\n[dev] Giriş kodu: ${mail.code}\n`);
		return true;
	}

	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({
			from: env.EMAIL_FROM,
			to: [mail.to],
			subject: mail.subject,
			text: `${mail.body}\n\n${mail.code}\n\n${mail.siteName}`,
			html: `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#1e293b">
<p>${mail.body.replace(/\n/g, '<br>')}</p>
<p style="font-size:28px;letter-spacing:6px;font-weight:600;color:#1e3a5f">${mail.code}</p>
<p style="color:#64748b;font-size:13px">${mail.siteName}</p></div>`
		})
	});
	return res.ok;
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
 * Metin düz yazı olarak gider (HTML yok). RESEND_API_KEY yoksa (yerel geliştirme) konsola yazılır.
 */
export async function sendFeedback(env: Env, mail: FeedbackMail): Promise<boolean> {
	if (!mail.to.length) return false;
	if (!env.RESEND_API_KEY) {
		if (!dev) return false;
		console.log(`\n[dev] Geri bildirim: ${mail.subject}\n${mail.text}\n`);
		return true;
	}
	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({
			from: env.FEEDBACK_FROM,
			to: mail.to,
			subject: mail.subject,
			text: mail.text,
			...(mail.replyTo ? { reply_to: mail.replyTo } : {})
		})
	});
	return res.ok;
}
