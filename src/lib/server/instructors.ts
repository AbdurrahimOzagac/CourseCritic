import { and, eq } from 'drizzle-orm';
import type { Db } from './db';
import { instructors } from './db/schema';
import { useAddSlot } from './limits';
import { foldText, slugify } from '#lib/text.ts';

/** Üniversitede aynı isimde (Türkçe karakterden bağımsız) hoca var mı? Onaylı ya da beklemede olabilir. */
export async function findInstructorByName(
	db: Db,
	universityId: string,
	name: string
): Promise<{ id: string; status: 'approved' | 'pending' } | undefined> {
	const folded = foldText(name);
	const all = await db
		.select({ id: instructors.id, name: instructors.name, status: instructors.status })
		.from(instructors)
		.where(eq(instructors.universityId, universityId));
	return all.find((i) => foldText(i.name) === folded);
}

async function createInstructor(
	db: Db,
	universityId: string,
	name: string,
	status: 'approved' | 'pending'
) {
	const slug = await uniqueSlug(db, universityId, slugify(name) || 'hoca');
	const [row] = await db
		.insert(instructors)
		.values({ universityId, name, slug, status })
		.returning({ id: instructors.id, status: instructors.status });
	return row;
}

const cleanName = (name: string) => name.replace(/\s+/g, ' ').trim();

/** Aynı isimde hoca varsa onu döndürür (onaylı ya da beklemede), yoksa yeni hoca oluşturur. (Admin yolları) */
export async function findOrCreateInstructor(
	db: Db,
	universityId: string,
	input: { name: string },
	opts: { status: 'approved' | 'pending' }
): Promise<{ id: string; status: 'approved' | 'pending' }> {
	const name = cleanName(input.name);
	return (
		(await findInstructorByName(db, universityId, name)) ??
		(await createInstructor(db, universityId, name, opts.status))
	);
}

/**
 * Öğrencinin yeni hoca eklemesi. İsim zaten varsa o hoca kullanılır ve sınır harcanmaz. Yoksa aylık sınır
 * (limits.ts) kontrol edilir ve hoca hemen görünür oluşturulur: onay beklemez, admin'e iş çıkarmaz.
 * Kötüye kullanıma karşı: isim biçimi ve küfür denetimi (review-form.ts), aylık sınır, benzer isim önerisi.
 */
export async function addInstructorForStudent(
	db: Db,
	secret: string,
	userEmailHash: string,
	universityId: string,
	rawName: string
): Promise<
	{ ok: true; id: string; status: 'approved' | 'pending' } | { ok: false; reason: 'limit' }
> {
	const name = cleanName(rawName);
	const existing = await findInstructorByName(db, universityId, name);
	if (existing) return { ok: true, ...existing };

	if (!(await useAddSlot(db, secret, 'instructor', userEmailHash)))
		return { ok: false, reason: 'limit' };

	return { ok: true, ...(await createInstructor(db, universityId, name, 'approved')) };
}

async function uniqueSlug(db: Db, universityId: string, base: string): Promise<string> {
	for (let n = 1; ; n++) {
		const slug = n === 1 ? base : `${base}-${n}`;
		if (
			!(await db.query.instructors.findFirst({
				where: and(eq(instructors.universityId, universityId), eq(instructors.slug, slug)),
				columns: { id: true }
			}))
		)
			return slug;
	}
}
