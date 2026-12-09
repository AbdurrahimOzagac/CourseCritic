import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import type { University } from './universities.ts';

/** `/[uni]/...` rotasındaki üniversite (hooks.server.ts doldurur ve gizliyse 404 verir). */
export function currentUniversity(event: Pick<RequestEvent, 'locals'>): University {
	const u = event.locals.university;
	if (!u) error(404, 'Sayfa bulunamadı');
	return u;
}

/**
 * Kullanıcı bu üniversitede içerik ekleyebilir / değerlendirme yazabilir mi? Herkes sadece kendi üniversitesinde
 * (e-posta alan adı); admin her yerde.
 */
export function canContribute(
	user: { role: 'user' | 'admin'; universityId: string | null } | null,
	universityId: string
): boolean {
	return !!user && (user.role === 'admin' || user.universityId === universityId);
}

/**
 * Değerlendirme, ders ekleme, düzeltme ve bildirim: sadece kendi üniversitesinde (admin her yerde). Değilse 403.
 * Güncel kullanım koşullarını kabul etmemiş kullanıcı önce koşullar sayfasına gider.
 */
export function requireOwnUniversity(event: Pick<RequestEvent, 'locals' | 'url'>): University {
	const university = currentUniversity(event);
	const user = event.locals.user;
	if (!canContribute(user, university.id))
		error(403, 'Sadece kendi üniversitenin derslerine katkıda bulunabilirsin');
	if (user && !user.termsAccepted) {
		redirect(303, `/kosullar?r=${encodeURIComponent(event.url.pathname)}#kabul`);
	}
	return university;
}
