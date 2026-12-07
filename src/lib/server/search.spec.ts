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
