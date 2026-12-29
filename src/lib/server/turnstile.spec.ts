import { describe, expect, it, vi } from 'vitest';
import { turnstileSiteKey, verifyTurnstile } from './turnstile.ts';

const env = { TURNSTILE_SECRET: 's3cret', TURNSTILE_SITE_KEY: 'site' } as unknown as Env;
const reply = (body: unknown, status = 200) =>
	vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe('turnstile', () => {
	it('site anahtarını sadece gizli anahtar varsa verir', () => {
		expect(turnstileSiteKey(env)).toBe('site');
		expect(turnstileSiteKey({ ...env, TURNSTILE_SECRET: '' } as Env)).toBeNull();
	});

	it('başarılı doğrulamayı kabul eder, IP göndermez', async () => {
		const f = reply({ success: true });
		expect(await verifyTurnstile(env, 'tok', f)).toBe(true);
		const body = (f.mock.calls[0] as unknown as [string, RequestInit])[1].body as URLSearchParams;
		expect(body.get('response')).toBe('tok');
		expect(body.has('remoteip')).toBe(false);
	});

	it('başarısız, eksik ya da ulaşılamayan doğrulamayı reddeder', async () => {
		expect(await verifyTurnstile(env, 'tok', reply({ success: false }))).toBe(false);
		expect(await verifyTurnstile(env, 'tok', reply({}, 500))).toBe(false);
		expect(await verifyTurnstile(env, '', reply({ success: true }))).toBe(false);
		expect(await verifyTurnstile(env, null, reply({ success: true }))).toBe(false);
		const broken = vi.fn(async () => {
			throw new Error('ağ');
		});
		expect(await verifyTurnstile(env, 'tok', broken)).toBe(false);
	});
});
