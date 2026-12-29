import { findProfanity } from '#lib/profanity.ts';
import { error, fail, redirect } from '@sveltejs/kit';
import { and, eq, sql } from 'drizzle-orm';
import { REPORT_HIDE_THRESHOLD } from '#lib/constants.ts';
import { reporterKey } from '#lib/server/auth.ts';
import { reports, reviews } from '#lib/server/db/schema.ts';
import {
	getCourseBySlug,
	getCourseInstructors,
	getCourseReviews,
	getEquivalents
} from '#lib/server/queries.ts';
import { currentUniversity, requireOwnUniversity } from '#lib/server/scope.ts';
import { summarizeReviews } from '#lib/summary.ts';
import { compareTerms, parseTermKey, termKey } from '#lib/terms.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { locals, params, url } = event;
	const course = await getCourseBySlug(locals.db, currentUniversity(event).id, params.slug);
	if (!course) error(404, 'Ders bulunamadı');

	const hocaSlug = url.searchParams.get('hoca') || undefined;
	const selectedTerm = parseTermKey(url.searchParams.get('donem'));
	const termFilter = { academicYear: selectedTerm?.academicYear, term: selectedTerm?.term };
	const userId = locals.user?.id ?? null;

	// Sorgular aynı anda gönderilir: veritabanına her gidiş-dönüş zaman alır. Değerlendirmeler adresteki hocaya göre
	// süzülür; hoca bu dersin hocası değilse aşağıda süzgeçsiz yeniden okunur (hatalı bağlantı, nadir).
	const [instructors, equivalents, department, filteredReviews, courseReports] = await Promise.all([
		getCourseInstructors(locals.db, course.id),
		getEquivalents(locals.db, course.id),
		locals.db.query.departments.findFirst({
			where: (t, { eq }) => eq(t.id, course.departmentId),
			columns: { code: true, nameTr: true, nameEn: true }
		}),
		getCourseReviews(locals.db, course.id, { ...termFilter, instructorSlug: hocaSlug }, userId),
		// "Bildirdin" bilgisi için (sadece giriş yapmış kullanıcıya)
		locals.user
			? locals.db.all<{ reviewId: string; reporterKey: string }>(sql`
					SELECT p.review_id AS reviewId, p.reporter_key AS reporterKey
					FROM reports p JOIN reviews r ON r.id = p.review_id
					WHERE r.course_id = ${course.id}
				`)
			: Promise.resolve([])
	]);

	const selectedInstructor = instructors.find((i) => i.slug === hocaSlug) ?? null;
	const reviewRows =
		hocaSlug && !selectedInstructor
			? await getCourseReviews(locals.db, course.id, termFilter, userId)
			: filteredReviews;

	// Dönem seçenekleri: seçili hocanın (ya da tüm hocaların) değerlendirildiği dönemler
	const termKeys = new Set<string>();
	const termOptions = (selectedInstructor ? [selectedInstructor] : instructors)
		.flatMap((i) => i.terms)
		.filter(
			(t) =>
				!termKeys.has(termKey(t.academicYear, t.term)) &&
				termKeys.add(termKey(t.academicYear, t.term))
		)
		.sort((a, b) => compareTerms(b, a));

	// "Bildirdin": bildirim anahtarından hesaplanır; bildirimler tabloda kimseye bağlı değildir
	if (locals.user && reviewRows.length) {
		const user = locals.user;
		const keys = await Promise.all(
			reviewRows.map((r) => reporterKey(locals.env.AUTH_SECRET, r.id, user.emailHash))
		);
		const mine = new Set(keys);
		const reported = new Set(
			courseReports.filter((p) => mine.has(p.reporterKey)).map((p) => p.reviewId)
		);
		for (const r of reviewRows) r.reportedByMe = reported.has(r.id);
	}

	return {
		course,
		department: department ?? null,
		equivalents,
		instructors,
		termOptions,
		selectedInstructor: selectedInstructor?.slug ?? '',
		selectedTerm: selectedTerm ? termKey(selectedTerm.academicYear, selectedTerm.term) : '',
		summary: summarizeReviews(reviewRows),
		reviews: reviewRows
	};
};

export const actions: Actions = {
	report: async (event) => {
		const { locals, params, request, url } = event;
		if (!locals.user) redirect(303, `/giris?r=${encodeURIComponent(url.pathname)}`);
		// Bildirim (3'ü yorumu gizler) sadece o üniversitenin öğrencisinden: başka okulun öğrencileri yorum gizletemez
		const university = requireOwnUniversity(event);
		const course = await getCourseBySlug(locals.db, university.id, params.slug);
		if (!course) error(404);
		const form = await request.formData();
		const reviewId = String(form.get('reviewId') ?? '');
		const reason =
			String(form.get('reason') ?? '')
				.trim()
				.slice(0, 500) || null;
		// Gerekçe admin'e gösterilir; o da küfür denetiminden geçer
		if (reason && findProfanity(reason).length) return fail(400, { reportError: 'profanity' });

		// Değerlendirme bu derse ait olmalı (adresteki üniversitenin kontrolü başka okulun yorumuna uygulanmasın)
		const review = await locals.db.query.reviews.findFirst({
			where: and(eq(reviews.id, reviewId), eq(reviews.courseId, course.id))
		});
		if (!review) return fail(404, { reportError: 'not_found' });
		if (review.userId === locals.user.id) return fail(400, { reportError: 'own_review' });

		// Kişi kullanıcı kimliğiyle değil, hesap silinip açılınca değişmeyen anahtarla tanınır (bkz. reports şeması)
		const key = await reporterKey(locals.env.AUTH_SECRET, reviewId, locals.user.emailHash);
		const inserted = await locals.db
			.insert(reports)
			.values({ reviewId, reporterKey: key, reason })
			.onConflictDoNothing()
			.returning({ reviewId: reports.reviewId });
		if (inserted.length) {
			// Sayaç her seferinde gerçek bildirimlerden yeniden hesaplanır; admin'in reddettikleri sayılmaz
			const active = sql`(SELECT COUNT(*) FROM ${reports} WHERE ${reports.reviewId} = ${reviewId} AND ${reports.dismissed} = 0)`;
			await locals.db
				.update(reviews)
				.set({
					reportCount: active,
					status: sql`CASE WHEN ${active} >= ${REPORT_HIDE_THRESHOLD} THEN 'hidden' ELSE ${reviews.status} END`
				})
				.where(eq(reviews.id, reviewId));
		}
		return { reported: reviewId };
	},

	delete: async ({ locals, request }) => {
		if (!locals.user) error(401);
		const form = await request.formData();
		const reviewId = String(form.get('reviewId') ?? '');
		await locals.db
			.delete(reviews)
			.where(and(eq(reviews.id, reviewId), eq(reviews.userId, locals.user.id)));
		return { deleted: reviewId };
	}
};
