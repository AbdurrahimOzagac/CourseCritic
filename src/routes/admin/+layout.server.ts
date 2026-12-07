import { listUniversities } from '#lib/server/universities.ts';
import type { LayoutServerLoad } from './$types';

// Erişim kontrolü hooks.server.ts'te (adminAccess); burası sadece üniversite seçicisi için liste verir
export const load: LayoutServerLoad = async ({ locals }) => ({
	adminUniversities: (await listUniversities(locals.db)).map((u) => ({
		id: u.id,
		shortName: u.shortName,
		hidden: u.status !== 'active'
	}))
});
