import { and, asc, eq, inArray } from 'drizzle-orm';
import { courses, instructors } from '#lib/server/db/schema.ts';
import { visibleUniversities } from '#lib/server/universities.ts';
import { matchesQuery } from '#lib/text.ts';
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

	const [allCourses, allInstructors] = await Promise.all([
		locals.db
			.select({
				id: courses.id,
				universityId: courses.universityId,
				code: courses.code,
				slug: courses.slug,
				nameTr: courses.nameTr,
				nameEn: courses.nameEn
			})
			.from(courses)
			.where(inArray(courses.universityId, scope))
			.orderBy(asc(courses.code)),
		locals.db
			.select({
				id: instructors.id,
				universityId: instructors.universityId,
				slug: instructors.slug,
				name: instructors.name
			})
			.from(instructors)
			.where(and(inArray(instructors.universityId, scope), eq(instructors.status, 'approved')))
			.orderBy(asc(instructors.name))
	]);

	const withUni = <T extends { universityId: string }>(x: T) => ({
		...x,
		universityShort: shortNames[x.universityId] ?? x.universityId
	});
	return {
		...base,
		courses: allCourses
			.filter((c) => matchesQuery(q, c.code, c.nameTr, c.nameEn))
			.slice(0, 50)
			.map(withUni),
		instructors: allInstructors
			.filter((i) => matchesQuery(q, i.name))
			.slice(0, 50)
			.map(withUni)
	};
};
