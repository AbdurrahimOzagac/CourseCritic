import { fail } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { requireAdmin } from '#lib/server/admin.ts';
import { parseDomainList } from '#lib/email.ts';
import {
	listUniversities,
	setUniversityDomains,
	setUniversityStatus
} from '#lib/server/universities.ts';
import type { Actions, PageServerLoad } from './$types';

/**
 * Üniversiteler: gizli üniversite veriyle hazırlanır, buradan tek tıkla açılır. Açıkken o üniversitenin e-posta
 * alan adıyla giriş yapılabilir; gizliyken sayfaları admin dışında 404 verir.
 */
export const load: PageServerLoad = async ({ locals }) => {
	const counts = await locals.db.all<{
		id: string;
		departments: number;
		courses: number;
		instructors: number;
		reviews: number;
	}>(sql`
		SELECT u.id,
			(SELECT COUNT(*) FROM departments d WHERE d.university_id = u.id) AS departments,
			(SELECT COUNT(*) FROM courses c WHERE c.university_id = u.id) AS courses,
			(SELECT COUNT(*) FROM instructors i WHERE i.university_id = u.id AND i.status = 'approved') AS instructors,
			(SELECT COUNT(*) FROM reviews r JOIN courses c ON c.id = r.course_id WHERE c.university_id = u.id) AS reviews
		FROM universities u
	`);
	const byId = new Map(counts.map((c) => [c.id, c]));
	return {
		universities: (await listUniversities(locals.db)).map((u) => ({
			...u,
			counts: byId.get(u.id) ?? { departments: 0, courses: 0, instructors: 0, reviews: 0 }
		}))
	};
};

const ID = /^[a-z][a-z0-9-]{1,30}$/;

export const actions: Actions = {
	open: async (event) => {
		requireAdmin(event);
		const id = String((await event.request.formData()).get('id') ?? '');
		const u = (await listUniversities(event.locals.db)).find((x) => x.id === id);
		if (!u) return fail(404, { id, error: 'not_found' as const });
		// Alan adı yoksa açmanın anlamı yok: kimse giriş yapamaz
		if (!u.domains.length) return fail(400, { id, error: 'no_domains' as const });
		// Bölümsüz üniversitede öğrenci ders ekleyemez, sayfalar boş kalır
		const [{ n }] = await event.locals.db.all<{ n: number }>(
			sql`SELECT COUNT(*) AS n FROM departments WHERE university_id = ${id}`
		);
		if (!n) return fail(400, { id, error: 'no_departments' as const });
		await setUniversityStatus(event.locals.db, id, 'active');
		return { id, done: 'opened' as const };
	},

	hide: async (event) => {
		requireAdmin(event);
		const id = String((await event.request.formData()).get('id') ?? '');
		if (!ID.test(id)) return fail(404, { id, error: 'not_found' as const });
		// Son açık üniversite gizlenmez: site herkese boş görünürdü
		const active = (await listUniversities(event.locals.db)).filter((u) => u.status === 'active');
		if (active.length === 1 && active[0].id === id)
			return fail(400, { id, error: 'last_active' as const });
		await setUniversityStatus(event.locals.db, id, 'hidden');
		return { id, done: 'hidden' as const };
	},

	domains: async (event) => {
		requireAdmin(event);
		const form = await event.request.formData();
		const id = String(form.get('id') ?? '');
		if (!ID.test(id)) return fail(404, { id, error: 'not_found' as const });
		const domains = parseDomainList(String(form.get('domains') ?? ''));
		if (domains.some((d) => !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)))
			return fail(400, { id, error: 'bad_domain' as const });
		// Bir alan adı iki üniversitede olamaz (giriş hangi okula yazacağını bilemez)
		const others = (await listUniversities(event.locals.db)).filter((u) => u.id !== id);
		if (domains.some((d) => others.some((u) => u.domains.includes(d))))
			return fail(400, { id, error: 'domain_taken' as const });
		await setUniversityDomains(event.locals.db, id, domains);
		return { id, done: 'domains' as const };
	}
};
