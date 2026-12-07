import { describe, expect, it } from 'vitest';
import { params } from './params';

const matches = async (v: string) => {
	const r = await params.uni['~standard'].validate(v);
	return !('issues' in r && r.issues) ? (r as { value: unknown }).value : null;
};

describe('uni param', () => {
	it('üniversite kodlarını kabul eder, sitenin kendi yollarını etmez', async () => {
		expect(await matches('hacettepe')).toBe('hacettepe');
		expect(await matches('tobb-etu')).toBe('tobb-etu');
		for (const v of ['admin', 'ders', 'giris', 'ara', 'Hacettepe', 'a', '1abc', 'x/y']) {
			expect(await matches(v)).toBeNull();
		}
	});
});
