import { redirect } from '@sveltejs/kit';
import { listDepartments } from '#lib/server/courses.ts';
import { homeSummary } from '#lib/server/queries.ts';
import { LEGACY_UNIVERSITY, visibleUniversities } from '#lib/server/universities.ts';
import type { PageServerLoad } from './$types';

/**
 * Ana sayfa. Tek üniversite açıkken o üniversitenin fakülte → bölüm seçimi doğrudan burada gösterilir (adres `/`
 * kalır); birden fazlaysa önce üniversite seçilir.
 */
export const load: PageServerLoad = async ({ locals, url }) => {
	// Eski bağlantılar: /?bolum=matematik → /hacettepe/bolum/matematik
	const legacy = url.searchParams.get('bolum');
	if (legacy) redirect(301, `/${LEGACY_UNIVERSITY}/bolum/${encodeURIComponent(legacy)}`);

	const list = await visibleUniversities(locals.db, locals.user);
	const universities = list.map((u) => ({
		id: u.id,
		nameTr: u.nameTr,
		nameEn: u.nameEn,
		shortName: u.shortName,
		hidden: u.status !== 'active'
	}));
	const single = list.length === 1 ? universities[0] : null;
	const [departments, summary] =
		list.length === 1
			? await Promise.all([listDepartments(locals.db, list[0]), homeSummary(locals.db, list[0].id)])
			: [[], null];
	return {
		universities,
		single,
		departments: departments.map(({ id: _id, ...d }) => d),
		summary
	};
};
