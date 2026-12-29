import { describe, expect, it } from 'vitest';
import { forget, memo, shared } from './memo.ts';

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

	it('süresi dolan kayıtları yeni kayıt eklenirken siler', async () => {
		let calls = 0;
		const load = async () => ++calls;
		await memo('t:old', 1000, load, 10_000);
		await memo('t:new', 1000, load, 20_000);
		// Eski kayıt silindi: aynı anahtar yeniden yüklenir
		expect(await memo('t:old', 1_000_000, load, 20_001)).toBe(3);
	});

	it('shared: Cloudflare önbelleği yoksa memo gibi çalışır', async () => {
		let calls = 0;
		const load = async () => ({ n: ++calls });
		expect(await shared('t:shared', 60, load)).toEqual({ n: 1 });
		expect(await shared('t:shared', 60, load)).toEqual({ n: 1 });
	});
});
