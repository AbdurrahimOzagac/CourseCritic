import { redirect } from '@sveltejs/kit';
import { LEGACY_UNIVERSITY } from '#lib/server/universities.ts';
import type { RequestHandler } from './$types';

/** Çok üniversiteli yapıdan önceki adresler: /hoca/... → /hacettepe/hoca/... (kalıcı yönlendirme). */
export const GET: RequestHandler = ({ params, url }) => {
	redirect(
		301,
		`/${LEGACY_UNIVERSITY}/hoca/${params.rest.split('/').map(encodeURIComponent).join('/')}${url.search}`
	);
};
