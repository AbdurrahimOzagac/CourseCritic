import { and, asc, eq } from 'drizzle-orm';
import { courses, instructors } from './db/schema.ts';
import { foldText } from '#lib/text.ts';
import type { Db } from './db/index.ts';
import { memo, shared } from './memo.ts';

/**
 * Arama ve bölüm ders sayıları için bir üniversitenin ders ve hoca listesi (Hacettepe'de ~8.500 ders). Her istekte
 * okumak D1 kotasını hızla tüketir; liste katalog sürümüyle (`universities.catalog_version`, ders/bölüm/hoca değişince
 * tetikleyiciyle artar) Cloudflare önbelleğinde tutulur. Değişiklik bir sonraki istekte görünür.
 */
const TTL_SECONDS = 24 * 60 * 60;

/** Katalog sürümünü taşıyan üniversite (önbellek anahtarı) */
export interface CatalogRef {
	id: string;
	catalogVersion: number;
}

export interface CatalogCourse {
	id: string;
	universityId: string;
	departmentId: string;
	code: string;
	slug: string;
	nameTr: string;
	nameEn: string | null;
}
export interface CatalogInstructor {
	id: string;
	universityId: string;
	slug: string;
	name: string;
}
interface Catalog {
	courses: CatalogCourse[];
	instructors: CatalogInstructor[];
}

export type SearchCourse = Omit<CatalogCourse, 'departmentId'> & {
	/** foldText(kod + adlar) */
	hay: string;
};
export type SearchInstructor = CatalogInstructor & { hay: string };
interface Corpus {
	courses: SearchCourse[];
	instructors: SearchInstructor[];
}

async function loadCatalog(db: Db, universityId: string): Promise<Catalog> {
	const [cs, is] = await Promise.all([
		// courses_catalog_idx: tabloya gitmeden, kod sırasıyla okunur
		db
			.select({
				id: courses.id,
				universityId: courses.universityId,
				departmentId: courses.departmentId,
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
	return { courses: cs, instructors: is };
}

/** Üniversitenin ders ve hoca listesi (önbellekli) */
export function catalog(db: Db, university: CatalogRef): Promise<Catalog> {
	return shared(`catalog:${university.id}:${university.catalogVersion}`, TTL_SECONDS, () =>
		loadCatalog(db, university.id)
	);
}

export function searchCorpus(db: Db, university: CatalogRef): Promise<Corpus> {
	return memo(
		`search:${university.id}:${university.catalogVersion}`,
		TTL_SECONDS * 1000,
		async () => {
			const { courses: cs, instructors: is } = await catalog(db, university);
			return {
				courses: cs.map(({ departmentId: _d, ...c }) => ({
					...c,
					hay: foldText(`${c.code} ${c.nameTr} ${c.nameEn ?? ''}`)
				})),
				instructors: is.map((i) => ({ ...i, hay: foldText(i.name) }))
			};
		}
	);
}

/** matchesQuery (text.ts) ile aynı kural, önceden katlanmış metin üzerinde: bitişik yazım ya da tüm kelimeler */
export function folded(query: string): (hay: string) => boolean {
	const q = foldText(query);
	const compact = q.replace(/ /g, '');
	const tokens = q.split(' ');
	return (hay) =>
		!q || hay.replace(/ /g, '').includes(compact) || tokens.every((t) => hay.includes(t));
}

/**
 * Sıralama: kodu sorguyla başlayanlar ("cmp2" → CMP 2xx), sonra adı sorguyla başlayanlar, sonra diğerleri.
 * Her grupta liste sırası (kod/ad) korunur.
 */
function rank(query: string) {
	const compact = foldText(query).replace(/ /g, '');
	return (hay: string, head: string) =>
		hay.replace(/ /g, '').startsWith(compact) ? 0 : head.startsWith(compact) ? 1 : 2;
}

/** Üniversitelerde arar; en fazla `limit` ders ve hoca (önce baştan eşleşenler, sonra kod/ad sırası). */
export async function search(db: Db, universities: CatalogRef[], query: string, limit = 50) {
	const match = folded(query);
	const score = rank(query);
	const corpora = await Promise.all(universities.map((u) => searchCorpus(db, u)));
	const strip = <T extends { hay: string }>({ hay: _hay, ...rest }: T) => rest;
	const top = <T extends { hay: string }>(items: T[], head: (x: T) => string) =>
		items
			.filter((x) => match(x.hay))
			.map((x, i) => ({ x, i, r: score(x.hay, head(x)) }))
			.sort((a, b) => a.r - b.r || a.i - b.i)
			.slice(0, limit)
			.map(({ x }) => strip(x));
	return {
		courses: top(
			corpora.flatMap((c) => c.courses),
			(c) => foldText(c.nameTr).replace(/ /g, '')
		),
		instructors: top(
			corpora.flatMap((c) => c.instructors),
			(i) => i.hay.replace(/ /g, '')
		)
	};
}
