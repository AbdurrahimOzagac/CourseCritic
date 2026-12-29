import { json } from '@sveltejs/kit';
import { visibleUniversities } from '#lib/server/universities.ts';
import { search } from '#lib/server/search.ts';
import type { RequestHandler } from './$types';

/**
 * Arama kutusu için anlık öneriler (yazarken). Arama sayfasıyla aynı kapsam kuralı: `uni` verilirse o üniversite,
 * yoksa görünen tüm üniversiteler. Liste Worker belleğindeki arama dizininden gelir (search.ts), D1'e gitmez.
 */
export const GET: RequestHandler = async ({ locals, url }) => {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	if (q.length < 2) return json({ courses: [], instructors: [] });
	const visible = await visibleUniversities(locals.db, locals.user);
	const scoped = visible.find((u) => u.id === url.searchParams.get('uni'));
	const scope = scoped ? [scoped.id] : visible.map((u) => u.id);
	if (!scope.length) return json({ courses: [], instructors: [] });

	const multiple = !scoped && visible.length > 1;
	const short = Object.fromEntries(visible.map((u) => [u.id, u.shortName]));
	const found = await search(locals.db, scope, q, 6);
	return json({
		courses: found.courses.map((c) => ({
			uni: c.universityId,
			slug: c.slug,
			code: c.code,
			nameTr: c.nameTr,
			nameEn: c.nameEn,
			universityShort: multiple ? short[c.universityId] : null
		})),
		instructors: found.instructors.slice(0, 4).map((i) => ({
			uni: i.universityId,
			slug: i.slug,
			name: i.name,
			universityShort: multiple ? short[i.universityId] : null
		}))
	});
};
