import { canContribute } from '#lib/server/scope.ts';
import type { LayoutServerLoad } from './$types';

/**
 * Üniversite sayfalarının ortak verisi. Üniversitenin var olup olmadığı ve gizliyse admin kontrolü
 * hooks.server.ts'te yapılır (burası veri isteklerinde atlanabilir); burası sadece görüntüleme içindir.
 */
export const load: LayoutServerLoad = ({ locals }) => {
	const u = locals.university!;
	return {
		university: {
			id: u.id,
			nameTr: u.nameTr,
			nameEn: u.nameEn,
			shortName: u.shortName,
			hidden: u.status !== 'active'
		},
		/** Kendi üniversitesi mi (değerlendirme / ekleme bağlantıları için; asıl kontrol form işlemlerinde). */
		canContribute: canContribute(locals.user, u.id)
	};
};
