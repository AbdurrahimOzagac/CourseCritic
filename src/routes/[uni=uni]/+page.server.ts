import { listDepartments } from '#lib/server/courses.ts';
import { currentUniversity } from '#lib/server/scope.ts';
import type { PageServerLoad } from './$types';

/**
 * Üniversite ana sayfası: önce fakülte, sonra bölüm seçilir; dersler bölüm sayfasında listelenir.
 * Seçili fakülte adreste durur (`?fakulte=…`), hesaba yazılmaz.
 */
export const load: PageServerLoad = async (event) => {
	const university = currentUniversity(event);
	return {
		departments: (await listDepartments(event.locals.db, university.id)).map(
			({ id: _id, ...d }) => d
		)
	};
};
