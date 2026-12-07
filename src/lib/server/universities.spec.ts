import { describe, expect, it } from 'vitest';
import {
	activeDomains,
	pickUniversity,
	universityForDomain,
	type University
} from './universities';
import { canContribute } from './scope';

const uni = (id: string, status: 'active' | 'hidden', domains: string[]): University => ({
	id,
	nameTr: id,
	nameEn: id,
	shortName: id,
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
