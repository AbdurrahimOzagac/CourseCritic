import {
	ATTENDANCE_OTHER_MAX_LENGTH,
	CHOICE_FIELDS,
	CHOICES,
	COMMENT_MAX_LENGTH,
	CRITERIA,
	CURVE_ANSWERS,
	FACT_ANSWERS,
	FACTS,
	MAX_ATTEMPTS,
	OUTCOMES,
	SCALE_MAX,
	SCALE_MIN,
	TERMS,
	type ChoiceField,
	type ChoiceValue,
	type Criterion,
	type CurveAnswer,
	type Fact,
	type FactAnswer,
	type Outcome,
	type Term
} from './constants';
import { findProfanity } from './profanity';
import { isTermAllowed } from './terms';

export const NEW_INSTRUCTOR = '__new__';

/** Hoca adı: en az iki sözcük (ad ve soyad), sadece harf, nokta, kesme işareti ve tire. */
export function isValidInstructorName(name: string): boolean {
	return /^\p{L}[\p{L}.'’-]*(?:\s+\p{L}[\p{L}.'’-]*)+$/u.test(name.trim());
}

export type FieldError =
	'required' | 'invalid' | 'profanity' | 'too_long' | 'future_term' | 'empty_review';

export type ChoiceAnswers = { [F in ChoiceField]: ChoiceValue<F> | null } & {
	/** Yoklama "Diğer" ise kısa açıklama; diğer seçeneklerde boş */
	attendanceOther: string | null;
};
/** `curve` eski kayıtlarda 'unknown' olabilir; formdan sadece 'yes' / 'no' gelir. */
export type FactAnswers = { [F in Exclude<Fact, 'curve'>]: FactAnswer | null } & {
	curve: CurveAnswer | null;
};

export interface ReviewInput
	extends Record<Criterion, number | null>, ChoiceAnswers, Omit<FactAnswers, 'curve'> {
	instructor: { id: string } | { name: string };
	academicYear: number;
	term: Term;
	attempts: number | null;
	outcome: Outcome | null;
	classAverage: number | null;
	curve: CurveAnswer | null;
	comment: string | null;
}

export type ReviewFormResult =
	| { ok: true; data: ReviewInput }
	| { ok: false; errors: Partial<Record<string, FieldError>>; profanity: string[] };

function str(form: FormData, key: string): string {
	const v = form.get(key);
	return typeof v === 'string' ? v.trim() : '';
}

function optionalInt(
	form: FormData,
	key: string,
	min: number,
	max: number
): number | null | 'invalid' {
	const raw = str(form, key);
	if (!raw) return null;
	const n = Number(raw);
	return Number.isInteger(n) && n >= min && n <= max ? n : 'invalid';
}

function optionalEnum<T extends string>(
	form: FormData,
	key: string,
	values: readonly T[]
): T | null | 'invalid' {
	const raw = str(form, key);
	if (!raw) return null;
	return (values as readonly string[]).includes(raw) ? (raw as T) : 'invalid';
}

export function parseReviewForm(form: FormData, now = new Date()): ReviewFormResult {
	const errors: Partial<Record<string, FieldError>> = {};
	let profanity: string[] = [];

	let instructor: ReviewInput['instructor'] | null = null;
	const instructorId = str(form, 'instructor');
	if (!instructorId) errors.instructor = 'required';
	else if (instructorId === NEW_INSTRUCTOR) {
		const name = str(form, 'newInstructorName');
		if (name.length < 3) errors.newInstructorName = 'required';
		else if (name.length > 100) errors.newInstructorName = 'too_long';
		else if (!isValidInstructorName(name)) errors.newInstructorName = 'invalid';
		else {
			const bad = findProfanity(name);
			if (bad.length) {
				errors.newInstructorName = 'profanity';
				profanity = profanity.concat(bad);
			} else instructor = { name };
		}
	} else instructor = { id: instructorId };

	const academicYear = Number(str(form, 'academicYear'));
	const term = str(form, 'term') as Term;
	if (!Number.isInteger(academicYear) || !academicYear) errors.academicYear = 'required';
	if (!TERMS.includes(term)) errors.term = 'required';
	if (!errors.academicYear && !errors.term && !isTermAllowed(academicYear, term, now)) {
		errors.term = 'future_term';
	}

	// Puanların hepsi isteğe bağlı: boş bırakılan kriter null kalır, ortalamaya girmez
	const ratings = {} as Record<Criterion, number | null>;
	for (const c of CRITERIA) {
		const raw = str(form, c);
		if (!raw) {
			ratings[c] = null;
			continue;
		}
		const n = Number(raw);
		if (!Number.isInteger(n) || n < SCALE_MIN || n > SCALE_MAX) errors[c] = 'invalid';
		else ratings[c] = n;
	}

	const attempts = optionalInt(form, 'attempts', 1, MAX_ATTEMPTS);
	if (attempts === 'invalid') errors.attempts = 'invalid';
	const outcome = optionalEnum(form, 'outcome', OUTCOMES);
	if (outcome === 'invalid') errors.outcome = 'invalid';
	const classAverage = optionalInt(form, 'classAverage', 0, 100);
	if (classAverage === 'invalid') errors.classAverage = 'invalid';
	const curve = optionalEnum(form, 'curve', CURVE_ANSWERS);
	if (curve === 'invalid') errors.curve = 'invalid';

	const choices = {} as Record<ChoiceField, string | null>;
	for (const f of CHOICE_FIELDS) {
		const v = optionalEnum(form, f, CHOICES[f] as readonly string[]);
		if (v === 'invalid') errors[f] = 'invalid';
		else choices[f] = v;
	}
	// Serbest metinler küfür denetiminden geçer
	function checkText(key: string, text: string | null, max: number) {
		if (!text) return;
		if (text.length > max) errors[key] = 'too_long';
		else {
			const bad = findProfanity(text);
			if (bad.length) {
				errors[key] = 'profanity';
				profanity = profanity.concat(bad);
			}
		}
	}

	const attendanceOther =
		choices.attendance === 'other'
			? str(form, 'attendanceOther').replace(/\s+/g, ' ') || null
			: null;
	checkText('attendanceOther', attendanceOther, ATTENDANCE_OTHER_MAX_LENGTH);

	const facts = {} as Record<Fact, FactAnswer | null>;
	for (const f of FACTS) {
		if (f === 'curve') continue;
		const v = optionalEnum(form, f, FACT_ANSWERS);
		if (v === 'invalid') errors[f] = 'invalid';
		else facts[f] = v;
	}

	const comment =
		str(form, 'comment')
			.replace(/\r\n/g, '\n')
			.replace(/\n{3,}/g, '\n\n') || null;
	checkText('comment', comment, COMMENT_MAX_LENGTH);

	// Boş bir değerlendirme anlamsız: en az bir puan ya da yorum olmalı
	if (!Object.keys(errors).length && CRITERIA.every((c) => ratings[c] === null) && !comment) {
		errors.ratings = 'empty_review';
	}

	if (Object.keys(errors).length || !instructor) return { ok: false, errors, profanity };

	return {
		ok: true,
		data: {
			instructor,
			academicYear,
			term,
			...ratings,
			...(choices as Omit<ChoiceAnswers, 'attendanceOther'>),
			attendanceOther,
			...(facts as Omit<FactAnswers, 'curve'>),
			attempts: attempts as number | null,
			outcome: outcome as Outcome | null,
			classAverage: classAverage as number | null,
			curve: curve as CurveAnswer | null,
			comment
		}
	};
}
