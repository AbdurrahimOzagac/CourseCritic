import { visibleUniversities } from '#lib/server/universities.ts';
import { search } from '#lib/server/search.ts';
import type { PageServerLoad } from './$types';

/**
 * Genel arama. `uni` verilirse (üniversite sayfasından aranınca) o üniversitede, yoksa görünen tüm üniversitelerde.
 * Gizli üniversiteler sadece admin'in aramasında çıkar.
 */
export const load: PageServerLoad = async ({ locals, url }) => {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const visible = await visibleUniversities(locals.db, locals.user);
	const scoped = visible.find((u) => u.id === url.searchParams.get('uni')) ?? null;
	const scope = scoped ? [scoped.id] : visible.map((u) => u.id);
	const shortNames = Object.fromEntries(visible.map((u) => [u.id, u.shortName]));

	const university = scoped
		? { id: scoped.id, nameTr: scoped.nameTr, nameEn: scoped.nameEn, shortName: scoped.shortName }
		: undefined;
	const base = { q, university, multiple: visible.length > 1 };
	if (!q || !scope.length) return { ...base, courses: [], instructors: [] };

	const found = await search(locals.db, scope, q);

	const withUni = <T extends { universityId: string }>(x: T) => ({
		...x,
		universityShort: shortNames[x.universityId] ?? x.universityId
	});
	return {
		...base,
		courses: found.courses.map(withUni),
		instructors: found.instructors.map(withUni)
	};
};
