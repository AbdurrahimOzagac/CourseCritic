import { and, asc, eq } from 'drizzle-orm';
import { courses, instructors } from './db/schema.ts';
import { foldText } from '#lib/text.ts';
import type { Db } from './db/index.ts';
import { memo } from './memo.ts';

/**
 * Arama için bir üniversitenin ders ve hoca listesi. Her aramada tüm dersleri okumak (Hacettepe'de ~8.500 satır)
 * D1 okuma kotasını hızla tüketir ve tekrar eden isteklerle kötüye kullanılabilir; liste Worker belleğinde kısa süre
 * tutulur. Yeni eklenen ders aramada en geç TTL sonra çıkar (dersin kendi sayfası hemen çalışır).
 */
const TTL_MS = 5 * 60 * 1000;

export interface SearchCourse {
	id: string;
	universityId: string;
	code: string;
	slug: string;
	nameTr: string;
	nameEn: string | null;
	/** foldText(kod + adlar) */
	hay: string;
}
export interface SearchInstructor {
	id: string;
	universityId: string;
	slug: string;
	name: string;
	hay: string;
}
interface Corpus {
	courses: SearchCourse[];
	instructors: SearchInstructor[];
}

async function load(db: Db, universityId: string): Promise<Corpus> {
	const [cs, is] = await Promise.all([
		db
			.select({
				id: courses.id,
				universityId: courses.universityId,
				code: courses.code,
				slug: courses.slug,
				nameTr: courses.nameTr,
				nameEn: courses.nameEn
			})
			.from(courses)
			.where(eq(courses.universityId, universityId))
			.orderBy(asc(courses.code)),
		db
			.select({
				id: instructors.id,
				universityId: instructors.universityId,
				slug: instructors.slug,
				name: instructors.name
			})
			.from(instructors)
			.where(and(eq(instructors.universityId, universityId), eq(instructors.status, 'approved')))
			.orderBy(asc(instructors.name))
	]);
	return {
		courses: cs.map((c) => ({ ...c, hay: foldText(`${c.code} ${c.nameTr} ${c.nameEn ?? ''}`) })),
		instructors: is.map((i) => ({ ...i, hay: foldText(i.name) }))
	};
}

export function searchCorpus(db: Db, universityId: string): Promise<Corpus> {
	return memo(`search:${universityId}`, TTL_MS, () => load(db, universityId));
}

/** matchesQuery (text.ts) ile aynı kural, önceden katlanmış metin üzerinde: bitişik yazım ya da tüm kelimeler */
export function folded(query: string): (hay: string) => boolean {
	const q = foldText(query);
	const compact = q.replace(/ /g, '');
	const tokens = q.split(' ');
	return (hay) =>
		!q || hay.replace(/ /g, '').includes(compact) || tokens.every((t) => hay.includes(t));
}

/** Üniversitelerde arar; en fazla `limit` ders ve hoca (üniversite sırasıyla, kod/ad sıralı). */
export async function search(db: Db, universityIds: string[], query: string, limit = 50) {
	const match = folded(query);
	const corpora = await Promise.all(universityIds.map((u) => searchCorpus(db, u)));
	const strip = <T extends { hay: string }>({ hay: _hay, ...rest }: T) => rest;
	return {
		courses: corpora
			.flatMap((c) => c.courses.filter((x) => match(x.hay)).slice(0, limit))
			.slice(0, limit)
			.map(strip),
		instructors: corpora
			.flatMap((c) => c.instructors.filter((x) => match(x.hay)).slice(0, limit))
			.slice(0, limit)
			.map(strip)
	};
}
