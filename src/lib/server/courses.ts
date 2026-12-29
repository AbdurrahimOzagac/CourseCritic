import { and, asc, eq, sql } from 'drizzle-orm';
import { forget, memo } from './memo.ts';
import type { CourseFields } from '#lib/course-form.ts';
import { courseSlug } from '#lib/text.ts';
import type { Db } from './db';
import { courses, departments } from './db/schema';

/** Bölüm kodu bu üniversitede yok (ya da yeni ders için bölüm verilmedi). */
export class UnknownDepartmentError extends Error {
	constructor(code: string) {
		super(code ? `Bilinmeyen bölüm: ${code}` : 'Bölüm belirtilmedi');
	}
}

export interface DepartmentItem {
	id: string;
	code: string;
	nameTr: string;
	nameEn: string;
	facultyTr: string | null;
	facultyEn: string | null;
	courseCount: number;
}

/** Üniversitenin bölümleri, fakülte ve ada göre sıralı (ders sayısıyla birlikte). */
/**
 * Bölümler ve ders sayıları. Sayım üniversitenin tüm derslerini okur (Hacettepe'de ~8.700 satır); ana sayfa her
 * görüntülendiğinde çalıştığı için kısa süre önbellekte tutulur (memo.ts).
 */
export function listDepartments(db: Db, universityId: string): Promise<DepartmentItem[]> {
	return memo(`departments:${universityId}`, 5 * 60 * 1000, () =>
		readDepartments(db, universityId)
	);
}

/** Bölüm ya da ders eklenince/değişince/silinince aynı Worker örneğinde bölüm listesi ve arama hemen yenilensin */
export function courseListChanged(universityId: string) {
	forget(`departments:${universityId}`);
	forget(`search:${universityId}`);
	forget(`home:${universityId}`);
}

async function readDepartments(db: Db, universityId: string): Promise<DepartmentItem[]> {
	return db
		.select({
			id: departments.id,
			code: departments.code,
			nameTr: departments.nameTr,
			nameEn: departments.nameEn,
			facultyTr: departments.facultyTr,
			facultyEn: departments.facultyEn,
			// Tablo adı açık yazılır: Drizzle alt sorguda sütunu tablosuz ("id") yazar, o da courses.id'ye bağlanır
			courseCount: sql<number>`(SELECT COUNT(*) FROM courses c WHERE c.department_id = "departments"."id")`
		})
		.from(departments)
		.where(eq(departments.universityId, universityId))
		.orderBy(asc(departments.facultyTr), asc(departments.nameTr));
}

export async function departmentIdByCode(
	db: Db,
	universityId: string,
	code: string
): Promise<string | undefined> {
	const row = await db.query.departments.findFirst({
		where: and(eq(departments.universityId, universityId), eq(departments.code, code)),
		columns: { id: true }
	});
	return row?.id;
}

async function resolveDepartment(db: Db, universityId: string, code: string): Promise<string> {
	const id = await departmentIdByCode(db, universityId, code);
	if (!id) throw new UnknownDepartmentError(code);
	return id;
}

function columns(fields: CourseFields) {
	return {
		code: fields.code,
		slug: courseSlug(fields.code),
		nameTr: fields.nameTr,
		nameEn: fields.nameEn,
		descriptionTr: fields.descriptionTr,
		descriptionEn: fields.descriptionEn,
		credits: fields.credits,
		ects: fields.ects,
		yearLevel: fields.yearLevel,
		kind: fields.kind,
		language: fields.language,
		prerequisites: fields.prerequisites
	};
}

/** Koda göre (üniversite içinde) ekler ya da günceller. CSV içe aktarma ve admin onayı kullanır. */
export async function upsertCourse(
	db: Db,
	universityId: string,
	fields: CourseFields
): Promise<{ id: string; slug: string; created: boolean }> {
	const values = columns(fields);
	const departmentId = fields.department
		? await resolveDepartment(db, universityId, fields.department)
		: null;
	const existing = await db.query.courses.findFirst({
		where: and(eq(courses.universityId, universityId), eq(courses.slug, values.slug))
	});
	if (existing) {
		await db
			.update(courses)
			.set({ ...values, ...(departmentId ? { departmentId } : {}) })
			.where(eq(courses.id, existing.id));
		courseListChanged(universityId);
		return { id: existing.id, slug: values.slug, created: false };
	}
	if (!departmentId) throw new UnknownDepartmentError('');
	const [row] = await db
		.insert(courses)
		.values({ ...values, universityId, departmentId })
		.returning({ id: courses.id });
	courseListChanged(universityId);
	return { id: row.id, slug: values.slug, created: true };
}

/** Yeni ders ekler; aynı kodda ders varsa dokunmaz ve `null` döner (öğrencinin eklediği dersler). */
export async function createCourse(
	db: Db,
	universityId: string,
	fields: CourseFields & { department: string }
): Promise<{ id: string; slug: string } | null> {
	const values = columns(fields);
	const departmentId = await resolveDepartment(db, universityId, fields.department);
	const [row] = await db
		.insert(courses)
		.values({ ...values, universityId, departmentId })
		.onConflictDoNothing()
		.returning({ id: courses.id });
	if (row) courseListChanged(universityId);
	return row ? { id: row.id, slug: values.slug } : null;
}

/** Dersi günceller; bölüm, dersin kendi üniversitesinde aranır. */
export async function updateCourse(
	db: Db,
	course: { id: string; universityId: string },
	fields: CourseFields
) {
	const id = course.id;
	const values = columns(fields);
	const departmentId = fields.department
		? await resolveDepartment(db, course.universityId, fields.department)
		: null;
	await db
		.update(courses)
		.set({ ...values, ...(departmentId ? { departmentId } : {}) })
		.where(eq(courses.id, id));
	courseListChanged(course.universityId);
	return values.slug;
}

export function courseToFields(
	c: typeof courses.$inferSelect,
	departmentCode: string | null
): CourseFields {
	return {
		department: departmentCode,
		code: c.code,
		nameTr: c.nameTr,
		nameEn: c.nameEn,
		descriptionTr: c.descriptionTr,
		descriptionEn: c.descriptionEn,
		credits: c.credits,
		ects: c.ects,
		yearLevel: c.yearLevel,
		kind: c.kind,
		language: c.language,
		prerequisites: c.prerequisites
	};
}
