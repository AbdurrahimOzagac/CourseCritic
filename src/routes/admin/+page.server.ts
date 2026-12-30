import { fail } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { requireAdmin } from '#lib/server/admin.ts';
import { brevoStatus, sendBrevoTest } from '#lib/server/mail.ts';
import { parseDomainList } from '#lib/email.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const brevo = brevoStatus(locals.env);
	const [counts] = await locals.db.all<{
		courses: number;
		instructors: number;
		reviews: number;
		users: number;
		reported: number;
		pendingInstructors: number;
		suggestions: number;
		banned: number;
	}>(sql`
		SELECT
			(SELECT COUNT(*) FROM courses) AS courses,
			(SELECT COUNT(*) FROM instructors WHERE status = 'approved') AS instructors,
			(SELECT COUNT(*) FROM reviews) AS reviews,
			(SELECT COUNT(*) FROM users) AS users,
			(SELECT COUNT(*) FROM reviews WHERE report_count > 0) AS reported,
			(SELECT COUNT(*) FROM instructors WHERE status = 'pending') AS pendingInstructors,
			(SELECT COUNT(*) FROM course_suggestions) AS suggestions,
			(SELECT COUNT(*) FROM banned_emails) AS banned
	`);
	return { counts, brevo: await brevo };
};

export const actions: Actions = {
	brevoTest: async (event) => {
		requireAdmin(event);
		const status = await sendBrevoTest(
			event.locals.env,
			parseDomainList(event.locals.env.ADMIN_EMAILS)
		);
		if (status < 200 || status >= 300) return fail(502, { brevoTest: status });
		return { brevoTest: status };
	}
};
