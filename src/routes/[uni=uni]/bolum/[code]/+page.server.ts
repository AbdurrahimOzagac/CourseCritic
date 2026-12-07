import { error } from '@sveltejs/kit';
import { listDepartments } from '#lib/server/courses.ts';
import { listCourses } from '#lib/server/queries.ts';
import { currentUniversity } from '#lib/server/scope.ts';
import type { PageServerLoad } from './$types';

/** Bir bölümün ders listesi. Bölüme üniversite sayfasındaki fakülte → bölüm seçiminden gelinir. */
export const load: PageServerLoad = async (event) => {
	const university = currentUniversity(event);
	const department = (await listDepartments(event.locals.db, university.id)).find(
		(d) => d.code === event.params.code
	);
	if (!department) error(404, 'Bölüm bulunamadı');
	const { id, ...rest } = department;
	return { department: rest, courses: await listCourses(event.locals.db, id) };
};
