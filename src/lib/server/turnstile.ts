import { dev } from '$app/env';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Form alanının adı (Turnstile kutusu bu adla gizli bir alan ekler). */
export const TURNSTILE_FIELD = 'cf-turnstile-response';

/**
 * Sayfaya gönderilecek site anahtarı. Gizli anahtar tanımlı değilse (yerel geliştirme) kutu gösterilmez.
 * Canlıda gizli anahtar yoksa kutu da çıkmaz ve verifyTurnstile reddeder: yapılandırma hatası sessizce
 * korumasız çalışmaz.
 */
export function turnstileSiteKey(env: Env): string | null {
	return env.TURNSTILE_SECRET ? env.TURNSTILE_SITE_KEY : null;
}

/**
 * Robot doğrulamasını Cloudflare'e sorar. IP adresi gönderilmez (anonimlik kuralı).
 * Cloudflare'e ulaşılamazsa reddeder: giriş kodu ve geri bildirim e-postaları korumasız gönderilmez.
 */
export async function verifyTurnstile(
	env: Env,
	token: unknown,
	fetchFn: typeof fetch = fetch
): Promise<boolean> {
	if (!env.TURNSTILE_SECRET) return dev;
	if (typeof token !== 'string' || !token || token.length > 2048) return false;
	try {
		const res = await fetchFn(VERIFY_URL, {
			method: 'POST',
			body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token })
		});
		if (!res.ok) return false;
		const data = (await res.json()) as { success?: boolean };
		return data.success === true;
	} catch {
		return false;
	}
}
