import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type {
	ChoiceField,
	ChoiceValue,
	CourseKind,
	CourseLanguage,
	Criterion,
	CriterionGroup,
	Fact,
	FACT_GROUPS,
	Outcome,
	Term
} from './constants';

type FactGroup = (typeof FACT_GROUPS)[number]['id'];

type Msg = () => string;

/** Paraglide mesajına anahtarla erişim (anahtarlar messages/*.json'da; `npm run check` eksikleri yakalamaz, testler yakalar). */
const messages = m as unknown as Record<string, Msg | undefined>;
export function msg(key: string): string {
	return messages[key]?.() ?? key;
}

/** Ölçek etiket kümesi: bazı kriterler aynı etiketleri paylaşır. */
const SCALE_KEYS: Record<Criterion, string> = {
	difficulty: 'difficulty',
	workload: 'workload',
	teachingValue: 'teachingValue',
	practicalValue: 'practicalValue',
	enjoyment: 'enjoyment',
	materials: 'materials',
	organization: 'organization',
	examAlignment: 'examAlignment',
	examRepetition: 'examRepetition',
	gradingFairness: 'gradingFairness',
	gradingGenerosity: 'gradingGenerosity',
	instructorClarity: 'quality',
	instructorAttitude: 'quality',
	instructorExpertise: 'expertise',
	instructorAvailability: 'availability',
	instructorLanguage: 'expertise',
	recommend: 'recommend'
};

const TERM_NAMES: Record<Term, Msg> = {
	fall: m.term_fall,
	spring: m.term_spring,
	summer: m.term_summer
};

const OUTCOME_NAMES: Record<Outcome, Msg> = {
	passed: m.outcome_passed,
	failed: m.outcome_failed,
	dropped: m.outcome_dropped,
	ongoing: m.outcome_ongoing
};

const KIND_NAMES: Record<CourseKind, Msg> = {
	compulsory: m.kind_compulsory,
	elective: m.kind_elective
};

export const criterionName = (c: Criterion) => msg(`criterion_${c}`);
export const criterionHint = (c: Criterion) => msg(`criterion_${c}_hint`);
/** level: 1-7 */
export const scaleLabel = (c: Criterion, level: number) =>
	level >= 1 && level <= 7 ? msg(`scale_${SCALE_KEYS[c]}_${level}`) : '';
export const scaleLabels = (c: Criterion) =>
	[1, 2, 3, 4, 5, 6, 7].map((n) => msg(`scale_${SCALE_KEYS[c]}_${n}`));
export const groupName = (g: CriterionGroup) => msg(`section_${g}`);
export const factGroupName = (g: FactGroup) => msg(`facts_${g}`);
export const factName = (f: Fact) => msg(`fact_${f}`);
export const factAnswerName = (a: 'yes' | 'no' | 'unknown') => msg(`answer_${a}`);
const CHOICE_PREFIX: Record<ChoiceField, string> = {
	deliveryLanguage: 'delivery',
	attendance: 'attendance',
	weeklyHours: 'hours',
	participation: 'participation'
};
export const choiceName = <F extends ChoiceField>(field: F, value: ChoiceValue<F>) =>
	msg(`${CHOICE_PREFIX[field]}_${value}`);
export const choiceFieldName = (field: ChoiceField) =>
	msg(`field_${field.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())}`);
export const courseLanguageName = (l: CourseLanguage) => msg(`lang_${l}`);
export const termName = (t: Term) => TERM_NAMES[t]();
export const outcomeName = (o: Outcome) => OUTCOME_NAMES[o]();
export const kindName = (k: CourseKind) => KIND_NAMES[k]();

/** "2025-2026 Güz" */
export function termLabel(academicYear: number, term: Term): string {
	return `${academicYear}-${academicYear + 1} ${termName(term)}`;
}

export function courseName(course: { nameTr: string; nameEn: string | null }): string {
	return getLocale() === 'en' && course.nameEn ? course.nameEn : course.nameTr;
}

export function courseDescription(course: {
	descriptionTr: string | null;
	descriptionEn: string | null;
}) {
	return getLocale() === 'en'
		? course.descriptionEn || course.descriptionTr
		: course.descriptionTr || course.descriptionEn;
}

/** Hocanın görünen adı: sadece ad soyad (ünvan tutulmaz, değişken bir bilgi). */
export function instructorName(i: { name: string }): string {
	return i.name;
}

export function formatAverage(value: number | null): string {
	return value === null
		? '–'
		: value.toLocaleString(getLocale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 });
}

export function departmentName(d: { nameTr: string; nameEn: string }): string {
	return getLocale() === 'en' ? d.nameEn : d.nameTr;
}

export function facultyName(d: { facultyTr: string | null; facultyEn: string | null }): string {
	return (getLocale() === 'en' ? d.facultyEn || d.facultyTr : d.facultyTr || d.facultyEn) ?? '';
}

export function universityName(u: { nameTr: string; nameEn: string }): string {
	return getLocale() === 'en' ? u.nameEn : u.nameTr;
}
