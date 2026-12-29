import { describe, expect, it } from 'vitest';
import {
	activeDomains,
	pickUniversity,
	universityForDomain,
	type University
} from './universities';
import { isRedirect } from '@sveltejs/kit';
import { canContribute, requireOwnUniversity } from './scope';
import type { SessionUser } from './auth';

const uni = (id: string, status: 'active' | 'hidden', domains: string[]): University => ({
	id,
	nameTr: id,
	nameEn: id,
	shortName: id,
	catalogVersion: 0,
	domains,
	status
});

const list = [
	uni('hacettepe', 'active', ['hacettepe.edu.tr']),
	uni('odtu', 'hidden', ['metu.edu.tr']),
	uni('bilkent', 'active', ['ug.bilkent.edu.tr'])
];

describe('universities', () => {
	it('alan adını açık üniversiteye eşler, gizli üniversiteye giriş yok', () => {
		expect(universityForDomain(list, 'hacettepe.edu.tr')?.id).toBe('hacettepe');
		expect(universityForDomain(list, 'ug.bilkent.edu.tr')?.id).toBe('bilkent');
		expect(universityForDomain(list, 'metu.edu.tr')).toBeNull();
		// Alt alan adı ayrıca yazılmadıkça kabul edilmez
		expect(universityForDomain(list, 'cs.hacettepe.edu.tr')).toBeNull();
		expect(activeDomains(list)).toEqual(['hacettepe.edu.tr', 'ug.bilkent.edu.tr']);
	});

	it('admin sayfalarında bilinmeyen seçim varsayılana düşer', () => {
		expect(pickUniversity(list, 'odtu').id).toBe('odtu');
		expect(pickUniversity(list, 'yok', null).id).toBe('hacettepe');
		expect(pickUniversity(list, '', 'bilkent').id).toBe('bilkent');
	});

	it('herkes sadece kendi üniversitesine katkıda bulunur, admin her yerde', () => {
		expect(canContribute(null, 'hacettepe')).toBe(false);
		expect(canContribute({ role: 'user', universityId: 'hacettepe' }, 'hacettepe')).toBe(true);
		expect(canContribute({ role: 'user', universityId: 'hacettepe' }, 'bilkent')).toBe(false);
		expect(canContribute({ role: 'user', universityId: null }, 'bilkent')).toBe(false);
		expect(canContribute({ role: 'admin', universityId: null }, 'bilkent')).toBe(true);
	});
});

describe('requireOwnUniversity', () => {
	const university = { id: 'hacettepe' } as unknown as University;
	const event = (user: SessionUser | null) =>
		({
			locals: { university, user },
			url: new URL('http://x/hacettepe/ders/cmp100/degerlendir')
		}) as never;
	const student = (termsAccepted: boolean): SessionUser => ({
		id: 'u',
		role: 'user',
		emailHash: 'h',
		universityId: 'hacettepe',
		termsAccepted
	});

	it('güncel koşulları kabul etmiş öğrenciyi geçirir', () => {
		expect(requireOwnUniversity(event(student(true)))).toBe(university);
	});

	it('koşulları kabul etmemiş öğrenciyi koşullar sayfasına yönlendirir', () => {
		try {
			requireOwnUniversity(event(student(false)));
			expect.unreachable();
		} catch (e) {
			expect(isRedirect(e)).toBe(true);
			expect((e as { location: string }).location).toBe(
				'/kosullar?r=%2Fhacettepe%2Fders%2Fcmp100%2Fdegerlendir#kabul'
			);
		}
	});

	it('başka üniversitenin öğrencisini koşullardan önce reddeder', () => {
		expect(() =>
			requireOwnUniversity(event({ ...student(false), universityId: 'odtu' }))
		).toThrow();
	});
});
