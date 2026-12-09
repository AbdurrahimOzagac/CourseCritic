import { visibleUniversities } from '#lib/server/universities.ts';
import type { LayoutServerLoad } from './$types';

// İstemciye kullanıcı kimliği gönderilmez, sadece giriş yapılıp yapılmadığı ve rol
export const load: LayoutServerLoad = async ({ locals }) => {
	// Başlıktaki alt yazı: tek üniversite açıkken onun adı (üniversite sayfalarında o üniversite gösterilir)
	const open = (await visibleUniversities(locals.db, null)).map((u) => ({
		id: u.id,
		nameTr: u.nameTr,
		nameEn: u.nameEn,
		shortName: u.shortName
	}));
	return {
		user: locals.user ? { role: locals.user.role, termsAccepted: locals.user.termsAccepted } : null,
		onlyUniversity: open.length === 1 ? open[0] : null
	};
};
