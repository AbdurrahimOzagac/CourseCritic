import { defineParams } from '@sveltejs/kit/params';

/** Sitenin kendi yollarıyla çakışmasın (üniversite kodu olarak kullanılamaz). */
const RESERVED = new Set([
	'admin',
	'ara',
	'bolum',
	'cikis',
	'ders',
	'geribildirim',
	'giris',
	'gizlilik',
	'hakkinda',
	'hesabim',
	'hoca',
	'kosullar'
]);

export const params = defineParams({
	/** Üniversite kodu (`hacettepe`, `odtu`, `tobb-etu`). Var olup olmadığına hooks.server.ts bakar. */
	uni: (param) => (/^[a-z][a-z0-9-]{1,30}$/.test(param) && !RESERVED.has(param) ? param : undefined)
});
