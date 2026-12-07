import { fail } from '@sveltejs/kit';
import { parseCourseFields } from '#lib/course-form.ts';
import { parseCsv } from '#lib/csv.ts';
import { requireAdmin } from '#lib/server/admin.ts';
import { courseListChanged, UnknownDepartmentError, upsertCourse } from '#lib/server/courses.ts';
import { courseInstructors, courses, departments } from '#lib/server/db/schema.ts';
import { findOrCreateInstructor } from '#lib/server/instructors.ts';
import { courseSlug } from '#lib/text.ts';
import { eq } from 'drizzle-orm';
import { listUniversities, pickUniversity } from '#lib/server/universities.ts';
import type { Actions, PageServerLoad } from './$types';

/** İçe aktarma seçili üniversiteye yapılır (`?uni=`, formda gizli alan). */
export const load: PageServerLoad = async ({ locals, url }) => ({
	uni: pickUniversity(await listUniversities(locals.db), url.searchParams.get('uni')).id
});

async function formUniversity(event: { locals: App.Locals }, form: FormData) {
	return pickUniversity(await listUniversities(event.locals.db), String(form.get('uni') ?? ''));
}

const KIND_ALIASES: Record<string, string> = {
	zorunlu: 'compulsory',
	compulsory: 'compulsory',
	required: 'compulsory',
	seçmeli: 'elective',
	secmeli: 'elective',
	elective: 'elective'
};

/** CSV başlıkları snake_case: name_tr → nameTr */
const toCamel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

async function readCsv(form: FormData): Promise<string> {
	const file = form.get('file');
	if (file instanceof File && file.size) return file.text();
	return String(form.get('csv') ?? '');
}

/** Bölüm kodu adreste kullanılır (`/<uni>/bolum/<kod>`) */
const DEPARTMENT_CODE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const clip = (v: string | undefined, n: number) => (v ?? '').trim().slice(0, n);

export const actions: Actions = {
	/** Bölümler koda göre eklenir ya da adları güncellenir (kataloğu olmayan üniversiteler için) */
	departments: async (event) => {
		requireAdmin(event);
		const form = await event.request.formData();
		const university = await formUniversity(event, form);
		const rows = parseCsv(await readCsv(form));
		if (!rows.length) return fail(400, { kind: 'departments', error: 'empty' });
		let count = 0;
		const errors: string[] = [];
		for (const [i, row] of rows.entries()) {
			const code = clip(row.code, 80);
			const nameTr = clip(row.name_tr, 200);
			const nameEn = clip(row.name_en, 200) || nameTr;
			if (!DEPARTMENT_CODE.test(code) || !nameTr) {
				errors.push(`${i + 2}. satır: code ve name_tr gerekli (kod: küçük harf, rakam, tire)`);
				continue;
			}
			const faculty = {
				facultyTr: clip(row.faculty_tr, 200) || null,
				facultyEn: clip(row.faculty_en, 200) || clip(row.faculty_tr, 200) || null
			};
			await event.locals.db
				.insert(departments)
				.values({ universityId: university.id, code, nameTr, nameEn, ...faculty })
				.onConflictDoUpdate({
					target: [departments.universityId, departments.code],
					set: { nameTr, nameEn, ...faculty }
				});
			count++;
		}
		courseListChanged(university.id);
		return { kind: 'departments', count, errors };
	},

	courses: async (event) => {
		requireAdmin(event);
		const form = await event.request.formData();
		const university = await formUniversity(event, form);
		const rows = parseCsv(await readCsv(form));
		if (!rows.length) return fail(400, { kind: 'courses', error: 'empty' });

		let created = 0;
		let updated = 0;
		const errors: string[] = [];
		for (const [i, row] of rows.entries()) {
			const camel = Object.fromEntries(Object.entries(row).map(([k, v]) => [toCamel(k), v]));
			if (camel.kind) camel.kind = KIND_ALIASES[camel.kind.toLocaleLowerCase('tr')] ?? camel.kind;
			const parsed = parseCourseFields((k) => camel[k]);
			if (!parsed.ok) {
				errors.push(
					`${i + 2}. satır (${row.code || '?'}): ${Object.entries(parsed.errors)
						.map(([k, v]) => `${k}=${v}`)
						.join(', ')}`
				);
				continue;
			}
			try {
				const r = await upsertCourse(event.locals.db, university.id, parsed.data);
				if (r.created) created++;
				else updated++;
			} catch (e) {
				if (!(e instanceof UnknownDepartmentError)) throw e;
				errors.push(`${i + 2}. satır (${row.code || '?'}): department=${parsed.data.department}`);
			}
		}
		return { kind: 'courses', created, updated, errors };
	},

	instructors: async (event) => {
		requireAdmin(event);
		const form = await event.request.formData();
		const university = await formUniversity(event, form);
		const rows = parseCsv(await readCsv(form));
		if (!rows.length) return fail(400, { kind: 'instructors', error: 'empty' });

		const allCourses = await event.locals.db
			.select({ id: courses.id, slug: courses.slug })
			.from(courses)
			.where(eq(courses.universityId, university.id));
		const bySlug = new Map(allCourses.map((c) => [c.slug, c.id]));

		let processed = 0;
		let links = 0;
		const errors: string[] = [];
		for (const [i, row] of rows.entries()) {
			const name = (row.name ?? '').trim();
			if (name.length < 3) {
				errors.push(`${i + 2}. satır: name eksik`);
				continue;
			}
			const instructor = await findOrCreateInstructor(
				event.locals.db,
				university.id,
				{ name },
				{ status: 'approved' }
			);
			processed++;
			for (const code of (row.courses ?? '')
				.split(/[;|]/)
				.map((c) => c.trim())
				.filter(Boolean)) {
				const courseId = bySlug.get(courseSlug(code));
				if (!courseId) {
					errors.push(`${i + 2}. satır: ders bulunamadı: ${code}`);
					continue;
				}
				await event.locals.db
					.insert(courseInstructors)
					.values({ courseId, instructorId: instructor.id })
					.onConflictDoNothing();
				links++;
			}
		}
		return { kind: 'instructors', processed, links, errors };
	}
};
