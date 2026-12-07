import { describe, expect, it } from 'vitest';
import { forget, memo } from './memo.ts';

describe('memo', () => {
	it('süre dolana kadar aynı sonucu verir, forget ile yeniler', async () => {
		let calls = 0;
		const load = async () => ++calls;
		expect(await memo('t:a', 1000, load, 0)).toBe(1);
		expect(await memo('t:a', 1000, load, 500)).toBe(1);
		expect(await memo('t:a', 1000, load, 1500)).toBe(2);
		forget('t:');
		expect(await memo('t:a', 1000, load, 1600)).toBe(3);
	});

	it('hatayı önbellekte tutmaz', async () => {
		await expect(memo('t:err', 1000, () => Promise.reject(new Error('x')), 0)).rejects.toThrow();
		await Promise.resolve();
		expect(await memo('t:err', 1000, async () => 'ok', 1)).toBe('ok');
	});
});
