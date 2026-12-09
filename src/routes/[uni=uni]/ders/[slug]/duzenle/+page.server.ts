import { error, fail, redirect } from '@sveltejs/kit';
import { eq, sql } from 'drizzle-orm';
import { parseCourseFields } from '#lib/course-form.ts';
import { requireAdmin } from '#lib/server/admin.ts';
import {
	courseListChanged,
	courseToFields,
	listDepartments,
	updateCourse
} from '#lib/server/courses.ts';
import { courseSuggestions, courses } from '#lib/server/db/schema.ts';
import { findProfanity } from '#lib/profanity.ts';
import { isUniqueViolation } from '#lib/server/db/errors.ts';
import { getCourseBySlug } from '#lib/server/queries.ts';
import { currentUniversity, requireOwnUniversity } from '#lib/server/scope.ts';
import { courseUrl, uniUrl } from '#lib/urls.ts';
import type { Actions, PageServerLoad } from './$types';

type Errors = Record<string, string>;

/** Bir hesabın aynı anda bekleyen en fazla ders düzeltme önerisi */
const MAX_PENDING_SUGGESTIONS = 20;

async function reviewCount(db: App.Locals['db'], courseId: string) {
	const [{ n }] = await db.all<{ n: number }>(
		sql`SELECT COUNT(*) AS n FROM reviews WHERE course_id = ${courseId}`
	);
	return n;
}

export const load: PageServerLoad = async (event) => {
	const { locals, params, url } = event;
	if (!locals.user) redirect(303, `/giris?r=${encodeURIComponent(url.pathname)}`);
	const university = requireOwnUniversity(event);
	const course = await getCourseBySlug(locals.db, university.id, params.slug);
	if (!course) error(404, 'Ders bulunamadı');
	const departments = await listDepartments(locals.db, university.id);
	const isAdmin = locals.user.role === 'admin';
	return {
		slug: course.slug,
		fields: courseToFields(
			course,
			departments.find((d) => d.id === course.departmentId)?.code ?? null
		),
		departments: departments.map(({ id: _id, ...d }) => d),
		isAdmin,
		/** Admin sadece değerlendirmesi olmayan dersi silebilir (yanlış ya da uydurma eklenen dersler için) */
		canDelete: isAdmin && (await reviewCount(locals.db, course.id)) === 0
	};
};

export const actions: Actions = {
	save: async (event) => {
		const { locals, params, request } = event;
		if (!locals.user) redirect(303, '/giris');
		const university = requireOwnUniversity(event);
		const course = await getCourseBySlug(locals.db, university.id, params.slug);
		if (!course) error(404);

		const form = await request.formData();
		const parsed = parseCourseFields((k) => form.get(k) as string | null);
		const note =
			String(form.get('note') ?? '')
				.trim()
				.slice(0, 1000) || null;
		// Öneri notu da küfür denetiminden geçer (admin'e gösterilir)
		const noteError = note && findProfanity(note).length ? { note: 'profanity' } : {};
		if (!parsed.ok || noteError.note) {
			return fail(400, { errors: { ...(parsed.ok ? {} : parsed.errors), ...noteError } as Errors });
		}

		if (locals.user.role === 'admin') {
			try {
				const slug = await updateCourse(locals.db, course, parsed.data);
				redirect(303, courseUrl(university.id, slug));
			} catch (e) {
				if (isUniqueViolation(e)) return fail(409, { errors: { code: 'invalid' } as Errors });
				throw e;
			}
		}

		// Bekleyen öneri sınırı: tek hesap admin kuyruğunu ve veritabanını doldurmasın
		const [{ n }] = await locals.db.all<{ n: number }>(
			sql`SELECT COUNT(*) AS n FROM course_suggestions WHERE user_id = ${locals.user.id}`
		);
		if (n >= MAX_PENDING_SUGGESTIONS) return fail(429, { errors: { limit: 'limit' } as Errors });

		await locals.db.insert(courseSuggestions).values({
			userId: locals.user.id,
			courseId: course.id,
			payload: JSON.stringify(parsed.data),
			note
		});
		return { suggested: true };
	},

	delete: async (event) => {
		requireAdmin(event);
		const db = event.locals.db;
		const university = currentUniversity(event);
		const course = await getCourseBySlug(db, university.id, event.params.slug);
		if (!course) error(404);
		if ((await reviewCount(db, course.id)) > 0)
			return fail(409, { errors: { delete: 'has_reviews' } as Errors });
		await db.delete(courses).where(eq(courses.id, course.id));
		courseListChanged(university.id);
		redirect(303, uniUrl(university.id));
	}
};
