import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMailState, sendFeedback, sendLoginCode } from './mail.ts';

const login = {
	to: 'a@b.edu.tr',
	code: '123456',
	siteName: 'DersSeç',
	subject: 'Kod',
	body: 'Kodun:'
};

function env(keys: { resend?: string; brevo?: string }): Env {
	return {
		EMAIL_FROM: 'DersSeç <giris@example.com>',
		FEEDBACK_FROM: 'Geri Bildirim <gb@example.com>',
		RESEND_API_KEY: keys.resend ?? '',
		BREVO_API_KEY: keys.brevo ?? ''
	} as unknown as Env;
}

let calls: { url: string; body: Record<string, unknown>; headers: Record<string, string> }[];
let statuses: Record<string, number>;

beforeEach(() => {
	resetMailState();
	calls = [];
	statuses = { resend: 200, brevo: 201 };
	vi.stubGlobal(
		'fetch',
		vi.fn(async (url: string, init: RequestInit) => {
			calls.push({
				url,
				body: JSON.parse(String(init.body)),
				headers: init.headers as Record<string, string>
			});
			const status = url.includes('resend') ? statuses.resend : statuses.brevo;
			return new Response(null, { status });
		})
	);
	vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe('mail', () => {
	it('Resend çalışıyorsa Brevo denenmez', async () => {
		expect(await sendLoginCode(env({ resend: 'r', brevo: 'b' }), login)).toBe(true);
		expect(calls.map((c) => c.url)).toEqual(['https://api.resend.com/emails']);
	});

	it('Resend sınıra ulaşınca Brevo kullanılır ve Resend bir süre atlanır', async () => {
		statuses.resend = 429;
		const e = env({ resend: 'r', brevo: 'b' });
		expect(await sendLoginCode(e, login)).toBe(true);
		expect(calls.map((c) => c.url)).toEqual([
			'https://api.resend.com/emails',
			'https://api.brevo.com/v3/smtp/email'
		]);
		const brevo = calls[1];
		expect(brevo.headers['api-key']).toBe('b');
		expect(brevo.body.sender).toEqual({ name: 'DersSeç', email: 'giris@example.com' });
		expect(brevo.body.to).toEqual([{ email: 'a@b.edu.tr' }]);
		expect(String(brevo.body.textContent)).toContain('123456');

		calls = [];
		expect(await sendLoginCode(e, login)).toBe(true);
		expect(calls.map((c) => c.url)).toEqual(['https://api.brevo.com/v3/smtp/email']);
	});

	it('Resend başka bir hata verirse de Brevo denenir; ikisi de olmazsa false', async () => {
		statuses.resend = 500;
		statuses.brevo = 400;
		expect(await sendLoginCode(env({ resend: 'r', brevo: 'b' }), login)).toBe(false);
		expect(calls).toHaveLength(2);
	});

	it('sadece Brevo anahtarı varsa doğrudan Brevo', async () => {
		expect(await sendLoginCode(env({ brevo: 'b' }), login)).toBe(true);
		expect(calls.map((c) => c.url)).toEqual(['https://api.brevo.com/v3/smtp/email']);
	});

	it('geri bildirimde cevap adresi Brevo biçimine çevrilir', async () => {
		statuses.resend = 429;
		await sendFeedback(env({ resend: 'r', brevo: 'b' }), {
			to: ['admin@example.com'],
			subject: 'Konu',
			text: 'Metin',
			replyTo: 'ogr@b.edu.tr'
		});
		expect(calls[1].body.replyTo).toEqual({ email: 'ogr@b.edu.tr' });
		expect(calls[0].body.reply_to).toBe('ogr@b.edu.tr');
	});
});
