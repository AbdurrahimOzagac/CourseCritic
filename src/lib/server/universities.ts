import { asc, eq } from 'drizzle-orm';
import type { Db } from './db';
import { universities } from './db/schema';
import { parseDomainList } from '../email';
import type { UniversityStatus } from '../constants';

export interface University {
	id: string;
	nameTr: string;
	nameEn: string;
	shortName: string;
	domains: string[];
	status: UniversityStatus;
}

/** İlk kurulumdaki (ve eski adreslerin yönlendirildiği) üniversite. */
export const LEGACY_UNIVERSITY = 'hacettepe';

function toUniversity(row: typeof universities.$inferSelect): University {
	return {
		id: row.id,
		nameTr: row.nameTr,
		nameEn: row.nameEn,
		shortName: row.shortName,
		domains: parseDomainList(row.domains),
		status: row.status
	};
}

/** Tüm üniversiteler (gizliler dahil), sıralı. */
export async function listUniversities(db: Db): Promise<University[]> {
	const rows = await db.select().from(universities).orderBy(asc(universities.sortOrder));
	return rows.map(toUniversity);
}

/** Kullanıcının görebildiği üniversiteler: açık olanlar, admin için gizliler de. */
export async function visibleUniversities(
	db: Db,
	user: { role: 'user' | 'admin' } | null
): Promise<University[]> {
	const all = await listUniversities(db);
	return user?.role === 'admin' ? all : all.filter((u) => u.status === 'active');
}

/** Adresteki üniversite. Yoksa ya da gizliyse ve kullanıcı admin değilse `null` (sayfa 404 verir). */
export async function universityForRequest(
	db: Db,
	id: string,
	user: { role: 'user' | 'admin' } | null
): Promise<University | null> {
	const row = await db.query.universities.findFirst({ where: eq(universities.id, id) });
	if (!row) return null;
	if (row.status !== 'active' && user?.role !== 'admin') return null;
	return toUniversity(row);
}

/**
 * E-posta adresinin alan adı hangi açık üniversiteye ait? Gizli üniversitelerin öğrencileri giriş yapamaz.
 * `null`: alan adı kabul edilmiyor.
 */
export function universityForDomain(list: University[], domain: string): University | null {
	return list.find((u) => u.status === 'active' && u.domains.includes(domain)) ?? null;
}

/** Girişte kabul edilen alan adları (açık üniversitelerin). */
export function activeDomains(list: University[]): string[] {
	return list.filter((u) => u.status === 'active').flatMap((u) => u.domains);
}

export async function setUniversityStatus(db: Db, id: string, status: UniversityStatus) {
	await db.update(universities).set({ status }).where(eq(universities.id, id));
}

export async function setUniversityDomains(db: Db, id: string, domains: string[]) {
	await db
		.update(universities)
		.set({ domains: domains.join(',') })
		.where(eq(universities.id, id));
}

/**
 * Admin sayfalarında seçili üniversite: form alanı ya da adresteki `?uni=`; yoksa ilk üniversite (Hacettepe).
 * Bilinmeyen değer de varsayılana düşer.
 */
export function pickUniversity(list: University[], ...candidates: (string | null | undefined)[]) {
	for (const c of candidates) {
		const found = c && list.find((u) => u.id === c);
		if (found) return found;
	}
	return list.find((u) => u.id === LEGACY_UNIVERSITY) ?? list[0];
}
