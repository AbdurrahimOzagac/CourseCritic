import { describe, expect, it } from 'vitest';
import {
	CHOICE_FIELDS,
	CHOICES,
	COURSE_LANGUAGES,
	CRITERIA,
	CRITERION_GROUPS,
	FACT_GROUPS,
	FACTS,
	type ChoiceField,
	type ChoiceValue
} from './constants';
import {
	choiceFieldName,
	choiceName,
	courseLanguageName,
	criterionHint,
	criterionName,
	factAnswerName,
	factGroupName,
	factName,
	groupName,
	scaleLabels
} from './i18n';
import { setLocale } from './paraglide/runtime.js';

/** `msg()` eksik anahtarda anahtarın kendisini döndürür (ör. "fact_midterm"); bu test onu yakalar. */
const looksLikeKey = (s: string) => /^[a-z]+(_[A-Za-z0-9]+)+$/.test(s);

function allTexts(): string[] {
	return [
		...CRITERIA.flatMap((c) => [criterionName(c), criterionHint(c), ...scaleLabels(c)]),
		...CRITERION_GROUPS.map((g) => groupName(g.id)),
		...FACT_GROUPS.map((g) => factGroupName(g.id)),
		...FACTS.map(factName),
		...(['yes', 'no', 'unknown'] as const).map(factAnswerName),
		...CHOICE_FIELDS.flatMap((f: ChoiceField) => [
			choiceFieldName(f),
			...(CHOICES[f] as readonly ChoiceValue<typeof f>[]).map((v) => choiceName(f, v))
		]),
		...COURSE_LANGUAGES.map(courseLanguageName)
	];
}

describe('anahtarla bulunan mesajlar', () => {
	for (const locale of ['tr', 'en'] as const) {
		it(`${locale}: hepsi tanımlı`, () => {
			setLocale(locale, { reload: false });
			const missing = allTexts().filter(looksLikeKey);
			expect(missing).toEqual([]);
			expect(scaleLabels('difficulty')).toHaveLength(7);
		});
	}
});
