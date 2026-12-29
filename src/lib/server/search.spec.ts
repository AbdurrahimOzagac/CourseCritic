import { describe, expect, it } from 'vitest';
import { foldText, matchesQuery } from '#lib/text.ts';
import { folded } from './search.ts';

describe('arama eşleşmesi', () => {
	it('matchesQuery ile aynı sonucu verir', () => {
		const rows = [
			'CMP 101 Programlamaya Giriş Introduction to Programming',
			'İST 201 Olasılık',
			'MAT 123 Analiz I'
		];
		for (const q of ['cmp101', 'CMP 101', 'programlama giriş', 'ist', 'İst 2', 'analiz', 'yok', ''])
			for (const r of rows) expect(folded(q)(foldText(r))).toBe(matchesQuery(q, r));
	});
});

describe('arama sıralaması', () => {
	it('kodu sorguyla başlayanları öne alır', async () => {
		const memo = await import('./memo.ts');
		const rows = [
			['ABC 100', 'Büyük Veri'],
			['AID 201', 'Veri Biliminin Temelleri'],
			['CMP 201', 'Veri Yapıları'],
			['CMP 461', 'Veri Tabanı Yönetim Sistemleri'],
			['STA 200', 'Uygulamalı Veri Analizi']
		].map(([code, nameTr], i) => ({
			id: String(i),
			universityId: 'u',
			code,
			slug: code,
			nameTr,
			departmentId: 'd',
			nameEn: null
		}));
		// Katalog sürüm 0 önbellekte (veritabanına gidilmez)
		memo.memo('catalog:u:0', 60_000, async () => ({ courses: rows, instructors: [] }));
		const u = [{ id: 'u', catalogVersion: 0 }];
		const { search } = await import('./search.ts');
		const db = {} as Parameters<typeof search>[0];
		expect((await search(db, u, 'cmp4')).courses.map((c) => c.code)).toEqual(['CMP 461']);
		// "veri": adı "Veri" ile başlayanlar, adında geçenden önce
		expect((await search(db, u, 'veri')).courses.map((c) => c.code)).toEqual([
			'AID 201',
			'CMP 201',
			'CMP 461',
			'ABC 100',
			'STA 200'
		]);
		expect((await search(db, u, 'cmp 2')).courses.map((c) => c.code)).toEqual(['CMP 201']);
	});
});
