import { error } from '@sveltejs/kit';
import { getApprovedInstructorBySlug, getInstructorCourses } from '#lib/server/queries.ts';
import { currentUniversity } from '#lib/server/scope.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { locals, params } = event;
	const instructor = await getApprovedInstructorBySlug(
		locals.db,
		currentUniversity(event).id,
		params.slug
	);
	if (!instructor) error(404, 'Hoca bulunamadı');
	return {
		instructor: { slug: instructor.slug, name: instructor.name },
		courses: await getInstructorCourses(locals.db, instructor.id)
	};
};
