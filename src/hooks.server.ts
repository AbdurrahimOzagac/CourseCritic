import { error, redirect } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { getDb } from '#lib/server/db/index.ts';
import { getEnv } from '#lib/server/env.ts';
import { validateSession } from '#lib/server/auth.ts';
import { adminAccess } from '#lib/server/admin.ts';
import { describeError } from '#lib/server/redact.ts';
import { findUniversity, visibleTo } from '#lib/server/universities.ts';

const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) => {
		return resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html
						.replace('%paraglide.lang%', locale)
						.replace('%paraglide.dir%', getTextDirection(locale))
			}
		);
	});

const handleAuth: Handle = async ({ event, resolve }) => {
	const env = getEnv();
	event.locals.env = env;
	event.locals.db = getDb(env.DB);
	// Oturum ve adresteki üniversite aynı anda okunur: veritabanına her gidiş-dönüş zaman alır
	const [user, university] = await Promise.all([
		validateSession(event.locals.db, event.cookies, {
			secret: env.AUTH_SECRET,
			emails: env.ADMIN_EMAILS
		}),
		event.params.uni ? findUniversity(event.locals.db, event.params.uni) : null
	]);
	event.locals.user = user;

	// Admin bölümü burada korunur: sayfalar, veri istekleri ve form işlemleri için tek kontrol noktası
	const access = adminAccess(event.route.id, event.locals.user);
	if (access === 'login') {
		redirect(303, `/giris?r=${encodeURIComponent(event.url.pathname + event.url.search)}`);
	}
	if (access === 'not_found') error(404, 'Sayfa bulunamadı');

	// Üniversite sayfaları: üniversite yoksa ya da gizliyse (admin dışında) 404. Burada, her istekte kontrol edilir
	// (admin kontrolüyle aynı nedenle: layout `load`'u veri isteklerinde atlanabilir).
	event.locals.university = null;
	if (event.params.uni) {
		event.locals.university = visibleTo(university, event.locals.user);
		if (!event.locals.university) error(404, 'Sayfa bulunamadı');
	}

	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'same-origin');
	response.headers.set('X-Frame-Options', 'DENY');
	// Site sadece HTTPS; kamera, mikrofon, konum gibi tarayıcı izinleri hiç kullanılmaz
	response.headers.set('Strict-Transport-Security', 'max-age=31536000');
	response.headers.set(
		'Permissions-Policy',
		'camera=(), microphone=(), geolocation=(), payment=()'
	);
	// Giriş yapmış kullanıcıya ya da giriş akışına ait sayfalar hiçbir önbellekte (ortak bilgisayar dahil) tutulmaz
	if (event.locals.user || event.url.pathname.startsWith('/giris')) {
		response.headers.set('Cache-Control', 'private, no-store');
	}
	return response;
};

// Auth önce çalışır: paraglide event kopyası oluşturduğu için platform gibi alanlar sonrasında erişilemeyebilir
export const handle = sequence(handleAuth, handleParaglide);

/**
 * Beklenmeyen hatalar sadece tür ve maskelenmiş mesajla loglanır: istek gövdesi, form verisi ya da e-posta adresi
 * log'a yazılmaz. Kullanıcıya genel bir mesaj döner.
 */
export const handleError: HandleServerError = ({ kind, error, event }) => {
	if (kind !== 'unknown') return;
	console.error(`[${event.route.id ?? 'yol yok'}] ${describeError(error)}`);
};
