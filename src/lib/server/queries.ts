import { and, asc, eq, sql } from 'drizzle-orm';
import type { Db } from './db';
import { courses, instructors, reviews } from './db/schema';
import {
	CHOICE_FIELDS,
	CRITERIA,
	FACTS,
	type CourseKind,
	type Criterion,
	type Outcome,
	type Term
} from '#lib/constants.ts';
import type { ChoiceAnswers, FactAnswers } from '#lib/review-form.ts';
import { shared } from './memo.ts';

/**
 * Görünür değerlendirme: yayında + hocası onaylı. Tüm sorgular bu koşulu kullanır. Hoca, değerlendirme başına birincil
 * anahtarla bakılır (`IN (SELECT ...)` her sorguda tüm hocaları okuyordu: ~1.000 satır).
 */
const VISIBLE = sql`r.status = 'published' AND EXISTS (SELECT 1 FROM instructors vi WHERE vi.id = r.instructor_id AND vi.status = 'approved')`;
const TERM_ORDER_SQL = sql`CASE r.term WHEN 'fall' THEN 1 WHEN 'spring' THEN 2 ELSE 3 END`;

export interface InstructorRef {
	id: string;
	slug: string;
	name: string;
}

export interface CourseListItem {
	id: string;
	code: string;
	slug: string;
	nameTr: string;
	nameEn: string | null;
	yearLevel: number | null;
	kind: CourseKind | null;
	reviewCount: number;
	/** Ortalama "Tavsiye" puanı (1-7) */
	recommend: number | null;
	instructors: InstructorRef[];
}

/**
 * Ders–hoca eşleşmeleri: admin'in girdikleri + görünür değerlendirmelerden gelenler. Kapsam (ders, hoca ya da bölüm)
 * iki kaynağa ayrı ayrı uygulanır: dışarıda süzülünce SQLite iki tabloyu da baştan sona okuyordu.
 */
async function courseInstructorPairs(
	db: Db,
	where: { courseId?: string; instructorId?: string; departmentId?: string } = {}
) {
	const scope = (alias: 'ci' | 'r') => {
		const t = sql.raw(alias);
		return sql.join(
			[
				where.courseId ? sql`${t}.course_id = ${where.courseId}` : undefined,
				where.instructorId ? sql`${t}.instructor_id = ${where.instructorId}` : undefined,
				where.departmentId
					? sql`${t}.course_id IN (SELECT id FROM courses WHERE department_id = ${where.departmentId})`
					: undefined,
				sql`1 = 1`
			].filter(Boolean) as ReturnType<typeof sql>[],
			sql` AND `
		);
	};
	return db.all<{ courseId: string } & InstructorRef>(sql`
		SELECT p.course_id AS courseId, i.id, i.slug, i.name
		FROM (
			SELECT ci.course_id, ci.instructor_id FROM course_instructors ci WHERE ${scope('ci')}
			UNION
			SELECT r.course_id, r.instructor_id FROM reviews r WHERE ${scope('r')} AND ${VISIBLE}
		) p
		JOIN instructors i ON i.id = p.instructor_id
		WHERE i.status = 'approved'
		ORDER BY i.name
	`);
}

/** Bölümün dersleri (değerlendirme özetleri ve hocalarıyla). */
export async function listCourses(db: Db, departmentId: string): Promise<CourseListItem[]> {
	const rows = await db.all<Omit<CourseListItem, 'instructors'>>(sql`
		SELECT c.id, c.code, c.slug, c.name_tr AS nameTr, c.name_en AS nameEn, c.year_level AS yearLevel, c.kind,
			COUNT(r.id) AS reviewCount,
			AVG(r.recommend) AS recommend
		FROM courses c
		LEFT JOIN reviews r ON r.course_id = c.id AND ${VISIBLE}
		WHERE c.department_id = ${departmentId}
		GROUP BY c.id
		ORDER BY c.code
	`);
	const ids = new Set(rows.map((r) => r.id));
	const pairs = await courseInstructorPairs(db, { departmentId });
	const byCourse = new Map<string, InstructorRef[]>();
	for (const { courseId, ...i } of pairs) {
		if (!ids.has(courseId)) continue;
		if (!byCourse.has(courseId)) byCourse.set(courseId, []);
		byCourse.get(courseId)!.push(i);
	}
	return rows.map((r) => ({ ...r, instructors: byCourse.get(r.id) ?? [] }));
}

export async function getCourseBySlug(db: Db, universityId: string, slug: string) {
	return db.query.courses.findFirst({
		where: and(eq(courses.universityId, universityId), eq(courses.slug, slug))
	});
}

export async function getEquivalents(db: Db, courseId: string) {
	return db.all<{
		id: string;
		code: string;
		slug: string;
		nameTr: string;
		nameEn: string | null;
	}>(sql`
		SELECT c.id, c.code, c.slug, c.name_tr AS nameTr, c.name_en AS nameEn
		FROM course_equivalents e
		JOIN courses c ON c.id = CASE WHEN e.course_a = ${courseId} THEN e.course_b ELSE e.course_a END
		WHERE e.course_a = ${courseId} OR e.course_b = ${courseId}
		ORDER BY c.code
	`);
}

export interface CourseInstructorRow extends InstructorRef {
	reviewCount: number;
	terms: { academicYear: number; term: Term }[];
}

export async function getCourseInstructors(
	db: Db,
	courseId: string
): Promise<CourseInstructorRow[]> {
	const pairs = await courseInstructorPairs(db, { courseId });
	const terms = await db.all<{
		instructorId: string;
		academicYear: number;
		term: Term;
		n: number;
	}>(sql`
		SELECT r.instructor_id AS instructorId, r.academic_year AS academicYear, r.term, COUNT(*) AS n
		FROM reviews r
		WHERE r.course_id = ${courseId} AND ${VISIBLE}
		GROUP BY r.instructor_id, r.academic_year, r.term
		ORDER BY r.academic_year DESC, ${TERM_ORDER_SQL} DESC
	`);
	return pairs.map(({ courseId: _c, ...i }) => {
		const own = terms.filter((t) => t.instructorId === i.id);
		return {
			...i,
			reviewCount: own.reduce((a, t) => a + t.n, 0),
			terms: own.map((t) => ({ academicYear: t.academicYear, term: t.term }))
		};
	});
}

/** Değerlendirmenin cevapları (puanlar, seçimler, evet/hayır); sütun adları şemadan alınır. */
export const ANSWER_KEYS = [...CRITERIA, ...CHOICE_FIELDS, 'attendanceOther', ...FACTS] as const;
export type Answers = Record<Criterion, number | null> & ChoiceAnswers & FactAnswers;

const ANSWER_COLUMNS = sql.raw(ANSWER_KEYS.map((k) => `r.${reviews[k].name} AS "${k}"`).join(', '));

export interface ReviewRow extends Answers {
	id: string;
	isMine: boolean;
	reportedByMe: boolean;
	instructor: InstructorRef;
	academicYear: number;
	term: Term;
	attempts: number | null;
	outcome: Outcome | null;
	classAverage: number | null;
	comment: string | null;
	edited: boolean;
}

type RawReview = Omit<ReviewRow, 'instructor' | 'isMine' | 'reportedByMe' | 'edited'> & {
	isMine: number;
	edited: number;
	iId: string;
	iSlug: string;
	iName: string;
};

export async function getCourseReviews(
	db: Db,
	courseId: string,
	filter: { instructorId?: string; instructorSlug?: string; academicYear?: number; term?: Term },
	userId: string | null
): Promise<ReviewRow[]> {
	const conditions = [sql`r.course_id = ${courseId}`, VISIBLE];
	if (filter.instructorId) conditions.push(sql`r.instructor_id = ${filter.instructorId}`);
	if (filter.instructorSlug) conditions.push(sql`i.slug = ${filter.instructorSlug}`);
	if (filter.academicYear && filter.term) {
		conditions.push(sql`r.academic_year = ${filter.academicYear} AND r.term = ${filter.term}`);
	}
	const rows = await db.all<RawReview>(sql`
		SELECT r.id, r.academic_year AS academicYear, r.term, ${ANSWER_COLUMNS},
			r.attempts, r.outcome, r.class_average AS classAverage, r.comment,
			r.updated_at IS NOT NULL AS edited,
			r.user_id = ${userId ?? ''} AS isMine,
			i.id AS iId, i.slug AS iSlug, i.name AS iName
		FROM reviews r
		JOIN instructors i ON i.id = r.instructor_id
		WHERE ${sql.join(conditions, sql` AND `)}
		ORDER BY r.academic_year DESC, ${TERM_ORDER_SQL} DESC, r.created_at DESC, r.id
	`);
	return rows.map(({ iId, iSlug, iName, isMine, edited, ...r }) => ({
		...r,
		isMine: !!isMine,
		reportedByMe: false,
		edited: !!edited,
		instructor: { id: iId, slug: iSlug, name: iName }
	}));
}

export async function getApprovedInstructorBySlug(db: Db, universityId: string, slug: string) {
	return db.query.instructors.findFirst({
		where: and(
			eq(instructors.universityId, universityId),
			eq(instructors.slug, slug),
			eq(instructors.status, 'approved')
		)
	});
}

export async function getInstructorCourses(db: Db, instructorId: string) {
	const pairs = await courseInstructorPairs(db, { instructorId });
	const courseIds = [...new Set(pairs.map((p) => p.courseId))];
	if (!courseIds.length) return [];
	const rows = await db.all<{
		id: string;
		code: string;
		slug: string;
		nameTr: string;
		nameEn: string | null;
	}>(sql`
		SELECT id, code, slug, name_tr AS nameTr, name_en AS nameEn FROM courses
		WHERE id IN (${sql.join(
			courseIds.map((id) => sql`${id}`),
			sql`, `
		)})
		ORDER BY code
	`);
	const terms = await db.all<{ courseId: string; academicYear: number; term: Term }>(sql`
		SELECT DISTINCT r.course_id AS courseId, r.academic_year AS academicYear, r.term
		FROM reviews r
		WHERE r.instructor_id = ${instructorId} AND ${VISIBLE}
		ORDER BY r.academic_year DESC, ${TERM_ORDER_SQL} DESC
	`);
	return rows.map((c) => ({
		...c,
		terms: terms
			.filter((t) => t.courseId === c.id)
			.map(({ academicYear, term }) => ({ academicYear, term }))
	}));
}

export async function listApprovedInstructors(db: Db, universityId: string) {
	return db
		.select({
			id: instructors.id,
			slug: instructors.slug,
			name: instructors.name
		})
		.from(instructors)
		.where(and(eq(instructors.universityId, universityId), eq(instructors.status, 'approved')))
		.orderBy(asc(instructors.name));
}

export async function courseInstructorIds(db: Db, courseId: string): Promise<Set<string>> {
	return new Set((await courseInstructorPairs(db, { courseId })).map((p) => p.id));
}

/**
 * Ana sayfa için üniversitedeki görünür değerlendirme sayısı (50'yi geçince gösterilir). Değerlendirmeler taranır;
 * sayı birkaç saat eskiyebilir, Cloudflare önbelleğinde tutulur.
 */
export function homeSummary(db: Db, universityId: string): Promise<{ reviewCount: number }> {
	return shared(`home:${universityId}`, 3 * 60 * 60, async () => {
		// CROSS JOIN: SQLite önce değerlendirmeleri tarar (üniversitenin ~8.500 dersini değil)
		const [row] = await db.all<{ n: number }>(sql`
			SELECT COUNT(*) AS n
			FROM reviews r CROSS JOIN courses c ON c.id = r.course_id
			WHERE c.university_id = ${universityId} AND ${VISIBLE}
		`);
		return { reviewCount: row?.n ?? 0 };
	});
}
