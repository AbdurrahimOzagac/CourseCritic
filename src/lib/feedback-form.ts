import { FEEDBACK_KINDS, FEEDBACK_MAX_LENGTH, type FeedbackKind } from './constants';
import { findProfanity } from './profanity';

export interface FeedbackInput {
	kind: FeedbackKind;
	message: string;
	/** İlgili sayfa (site içi yol ya da adres), isteğe bağlı */
	page: string | null;
	/** Cevap istenirse e-posta; sadece iletilen e-postada kullanılır, saklanmaz */
	replyTo: string | null;
}

export type FeedbackError = 'required' | 'invalid' | 'too_short' | 'too_long' | 'profanity';

export type FeedbackResult =
	| { ok: true; data: FeedbackInput }
	| { ok: false; errors: Partial<Record<keyof FeedbackInput, FeedbackError>> };

const str = (form: FormData, key: string) => {
	const v = form.get(key);
	return typeof v === 'string' ? v.trim() : '';
};

export function parseFeedbackForm(form: FormData): FeedbackResult {
	const errors: Partial<Record<keyof FeedbackInput, FeedbackError>> = {};

	const kind = str(form, 'kind') as FeedbackKind;
	if (!FEEDBACK_KINDS.includes(kind)) errors.kind = 'required';

	const message = str(form, 'message').replace(/\r\n/g, '\n');
	if (!message) errors.message = 'required';
	else if (message.length < 10) errors.message = 'too_short';
	else if (message.length > FEEDBACK_MAX_LENGTH) errors.message = 'too_long';
	else if (findProfanity(message).length) errors.message = 'profanity';

	const page = str(form, 'page').replace(/\s+/g, '').slice(0, 300) || null;

	const replyTo = str(form, 'replyTo') || null;
	if (
		replyTo &&
		(replyTo.length > 254 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(replyTo))
	)
		errors.replyTo = 'invalid';

	if (Object.keys(errors).length) return { ok: false, errors };
	return { ok: true, data: { kind, message, page, replyTo } };
}
