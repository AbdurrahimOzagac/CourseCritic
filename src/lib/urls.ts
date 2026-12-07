/** Üniversite içi adresler. Tüm bağlantılar buradan üretilir: `/odtu/ders/ceng140`. */
export const uniUrl = (uni: string) => `/${uni}`;

export const departmentUrl = (uni: string, code: string) => `/${uni}/bolum/${code}`;

export const courseUrl = (uni: string, slug: string, sub = '') =>
	`/${uni}/ders/${slug}${sub ? `/${sub}` : ''}`;

export const instructorUrl = (uni: string, slug: string) => `/${uni}/hoca/${slug}`;

export const addCourseUrl = (uni: string, departmentCode?: string) =>
	`/${uni}/ders/oner${departmentCode ? `?bolum=${encodeURIComponent(departmentCode)}` : ''}`;

/** Fakülte seçili üniversite ana sayfası. */
export const facultyUrl = (uni: string, faculty: string) =>
	`/${uni}?fakulte=${encodeURIComponent(faculty)}`;
