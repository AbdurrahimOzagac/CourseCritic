import { error, fail, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { reviews } from '#lib/server/db/schema.ts';
import { dayStart } from '#lib/server/time.ts';
import { addInstructorForStudent } from '#lib/server/instructors.ts';
import { REVIEWS_PER_DAY, addAllowance, useDailySlot } from '#lib/server/limits.ts';
import {
	ANSWER_KEYS,
	courseInstructorIds,
	getCourseBySlug,
	listApprovedInstructors,
	type Answers
} from '#lib/server/queries.ts';
import { parseReviewForm } from '#lib/review-form.ts';
import { selectableYears } from '#lib/terms.ts';
import { isUniqueViolation } from '#lib/server/db/errors.ts';
import { requireOwnUniversity } from '#lib/server/scope.ts';
import { courseUrl } from '#lib/urls.ts';
import type { Actions, PageServerLoad } from './$types';

/** Puanlar, seçimler ve evet/hayır cevapları (çan eğrisi dahil). */
function pickAnswers(source: Answers): Answers {
	return Object.fromEntries(ANSWER_KEYS.map((k) => [k, source[k] ?? null])) as Answers;
}

export const load: PageServerLoad = async (event) => {
	const { locals, params, url } = event;
	if (!locals.user) redirect(303, `/giris?r=${encodeURIComponent(url.pathname + url.search)}`);
	const university = requireOwnUniversity(event);

	const course = await getCourseBySlug(locals.db, university.id, params.slug);
	if (!course) error(404, 'Ders bulunamadı');

	const [all, linked, instructorAdds] = await Promise.all([
		listApprovedInstructors(locals.db, university.id),
		courseInstructorIds(locals.db, course.id),
		addAllowance(locals.db, locals.env.AUTH_SECRET, 'instructor', locals.user.emailHash)
	]);

	const reviewId = url.searchParams.get('id');
	const existing = reviewId
		? await locals.db.query.reviews.findFirst({
				where: and(
					eq(reviews.id, reviewId),
					eq(reviews.userId, locals.user.id),
					eq(reviews.courseId, course.id)
				)
			})
		: null;
	if (reviewId && !existing) error(404, 'Değerlendirme bulunamadı');

	const preselected = all.find((i) => i.slug === url.searchParams.get('hoca'))?.id ?? '';

	return {
		course: {
			id: course.id,
			code: course.code,
			slug: course.slug,
			nameTr: course.nameTr,
			nameEn: course.nameEn
		},
		courseInstructors: all.filter((i) => linked.has(i.id)),
		otherInstructors: all.filter((i) => !linked.has(i.id)),
		years: selectableYears(),
		existing: existing
			? {
					id: existing.id,
					instructor: existing.instructorId,
					academicYear: existing.academicYear,
					term: existing.term,
					...pickAnswers(existing),
					attempts: existing.attempts,
					outcome: existing.outcome,
					classAverage: existing.classAverage,
					comment: existing.comment
				}
			: null,
		preselected,
		/** Bu ay kaç yeni hoca eklendiği ve kalan hak: "listede yok" seçilince uyarı olarak gösterilir */
		instructorAdds
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { locals, params, request, url } = event;
		if (!locals.user) redirect(303, `/giris?r=${encodeURIComponent(url.pathname)}`);
		const university = requireOwnUniversity(event);
		const course = await getCourseBySlug(locals.db, university.id, params.slug);
		if (!course) error(404);

		const form = await request.formData();
		const parsed = parseReviewForm(form);
		if (!parsed.ok) return fail(400, { errors: parsed.errors, profanity: parsed.profanity });
		const data = parsed.data;

		let instructorId: string;
		if ('id' in data.instructor) {
			// Hoca aynı üniversiteden olmalı
			const found = await locals.db.query.instructors.findFirst({
				where: (t, { and, eq }) =>
					and(eq(t.id, (data.instructor as { id: string }).id), eq(t.universityId, university.id))
			});
			if (!found) return fail(400, { errors: { instructor: 'invalid' as const }, profanity: [] });
			instructorId = found.id;
		} else {
			// Öğrencinin eklediği hoca hemen görünür (onay yok). Admin de aynı yoldan geçer.
			const created = await addInstructorForStudent(
				locals.db,
				locals.env.AUTH_SECRET,
				locals.user.emailHash,
				university.id,
				data.instructor.name
			);
			if (!created.ok) {
				return fail(429, { errors: { newInstructorName: 'limit' as const }, profanity: [] });
			}
			instructorId = created.id;
		}

		const values = {
			courseId: course.id,
			instructorId,
			academicYear: data.academicYear,
			term: data.term,
			...pickAnswers(data),
			attempts: data.attempts,
			outcome: data.outcome,
			classAverage: data.classAverage,
			comment: data.comment
		};

		const reviewId = String(form.get('id') ?? '');
		try {
			if (reviewId) {
				const updated = await locals.db
					.update(reviews)
					.set({ ...values, updatedAt: dayStart() })
					.where(
						and(
							eq(reviews.id, reviewId),
							eq(reviews.userId, locals.user.id),
							eq(reviews.courseId, course.id)
						)
					)
					.returning({ id: reviews.id });
				if (!updated.length) error(404);
			} else {
				// Yeni değerlendirme: hesap başına günlük sınır (sayaç kimseye bağlanmaz)
				if (
					!(await useDailySlot(
						locals.db,
						locals.env.AUTH_SECRET,
						'review',
						locals.user.emailHash,
						REVIEWS_PER_DAY
					))
				) {
					return fail(429, { errors: { limit: 'limit' as const }, profanity: [] });
				}
				await locals.db.insert(reviews).values({ ...values, userId: locals.user.id });
			}
		} catch (e) {
			if (isUniqueViolation(e)) {
				return fail(409, { errors: { term: 'duplicate' as const }, profanity: [] });
			}
			throw e;
		}

		const instructor = await locals.db.query.instructors.findFirst({
			where: (t, { eq }) => eq(t.id, instructorId),
			columns: { slug: true }
		});
		redirect(303, `${courseUrl(university.id, course.slug)}?hoca=${instructor?.slug ?? ''}`);
	}
};
