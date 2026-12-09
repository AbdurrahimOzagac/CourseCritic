import { describe, expect, it } from 'vitest';
import { parseFeedbackForm } from './feedback-form';

function form(values: Record<string, string>) {
	const f = new FormData();
	for (const [k, v] of Object.entries(values)) f.set(k, v);
	return f;
}

describe('parseFeedbackForm', () => {
	it('accepts a message with optional fields', () => {
		const r = parseFeedbackForm(
			form({
				kind: 'bug',
				message: 'Arama sonuçları boş geliyor.',
				page: ' /ara?q=x ',
				replyTo: ''
			})
		);
		expect(r).toEqual({
			ok: true,
			data: {
				kind: 'bug',
				message: 'Arama sonuçları boş geliyor.',
				page: '/ara?q=x',
				replyTo: null
			}
		});
	});

	it('rejects missing kind, short or profane messages and bad reply addresses', () => {
		const r = parseFeedbackForm(form({ kind: 'x', message: 'kısa', replyTo: 'a@b' }));
		expect(r.ok).toBe(false);
		if (!r.ok)
			expect(r.errors).toEqual({ kind: 'required', message: 'too_short', replyTo: 'invalid' });
		const p = parseFeedbackForm(form({ kind: 'other', message: 'bu site amk berbat' }));
		expect(!p.ok && p.errors.message).toBe('profanity');
	});

	it('rejects header-like reply addresses', () => {
		const r = parseFeedbackForm(
			form({ kind: 'other', message: 'Cevap bekliyorum lütfen.', replyTo: 'a@b.com, c@d.com' })
		);
		expect(!r.ok && r.errors.replyTo).toBe('invalid');
	});
});
