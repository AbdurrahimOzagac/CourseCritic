import { redirect } from '@sveltejs/kit';
import { and, eq, sql } from 'drizzle-orm';
import { reviews } from '#lib/server/db/schema.ts';
import type { Term } from '#lib/constants.ts';
import { deleteUser, destroySession } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) redirect(303, '/giris?r=/hesabim');
	const reviews = await locals.db.all<{
		id: string;
		academicYear: number;
		term: Term;
		status: 'published' | 'hidden';
		courseCode: string;
		courseSlug: string;
		universityId: string;
		courseNameTr: string;
		courseNameEn: string | null;
		instructorName: string;
		instructorStatus: 'approved' | 'pending';
	}>(sql`
		SELECT r.id, r.academic_year AS academicYear, r.term, r.status,
			c.code AS courseCode, c.slug AS courseSlug, c.university_id AS universityId, c.name_tr AS courseNameTr, c.name_en AS courseNameEn,
			i.name AS instructorName, i.status AS instructorStatus
		FROM reviews r
		JOIN courses c ON c.id = r.course_id
		JOIN instructors i ON i.id = r.instructor_id
		WHERE r.user_id = ${locals.user.id}
		ORDER BY r.created_at DESC, r.id
	`);
	return { reviews };
};

export const actions: Actions = {
	/** Kendi değerlendirmesini siler (başkasınınkine dokunamaz: user_id koşulu) */
	deleteReview: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/giris?r=/hesabim');
		const reviewId = String((await request.formData()).get('reviewId') ?? '');
		await locals.db
			.delete(reviews)
			.where(and(eq(reviews.id, reviewId), eq(reviews.userId, locals.user.id)));
		return { deleted: reviewId };
	},
	deleteAccount: async ({ locals, cookies }) => {
		if (!locals.user) redirect(303, '/giris');
		await destroySession(locals.db, cookies);
		await deleteUser(locals.db, locals.env.AUTH_SECRET, locals.user.id);
		redirect(303, '/');
	}
};
