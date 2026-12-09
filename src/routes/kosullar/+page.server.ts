import { redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { TERMS_VERSION } from '#lib/constants.ts';
import { users } from '#lib/server/db/schema.ts';
import { safeRedirectPath } from '#lib/server/redirect.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => ({
	contact: locals.env.CONTACT_EMAIL,
	// Giriş yapmış ama güncel sürümü kabul etmemiş kullanıcıya sayfa sonunda kabul düğmesi gösterilir
	mustAccept: !!locals.user && !locals.user.termsAccepted,
	r: safeRedirectPath(url.searchParams.get('r'))
});

export const actions: Actions = {
	accept: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/giris?r=/kosullar');
		const form = await request.formData();
		await locals.db
			.update(users)
			.set({ termsVersion: TERMS_VERSION })
			.where(eq(users.id, locals.user.id));
		redirect(303, safeRedirectPath(String(form.get('r') ?? '')));
	}
};
