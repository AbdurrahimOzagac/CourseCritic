export const TERMS = ['fall', 'spring', 'summer'] as const;
export type Term = (typeof TERMS)[number];

export const OUTCOMES = ['passed', 'failed', 'dropped', 'ongoing'] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const CURVE_ANSWERS = ['yes', 'no', 'unknown'] as const;
export type CurveAnswer = (typeof CURVE_ANSWERS)[number];

export const COURSE_KINDS = ['compulsory', 'elective'] as const;
export type CourseKind = (typeof COURSE_KINDS)[number];

/**
 * Kullanım koşullarının sürümü ve yürürlük tarihi. Koşullar kullanıcı aleyhine değişirse sürüm artırılır; giriş
 * yapmış kullanıcılar katkıda bulunmadan önce yeni sürümü kabul eder (TBK 24: tek taraflı değişiklik geçersizdir).
 */
export const TERMS_VERSION = 1;
export const TERMS_DATE = '2026-12-09';

/** Dersin resmi dili (dersin bilgisi; ders eklenirken girilir). */
export const COURSE_LANGUAGES = ['tr', 'en', 'other'] as const;
export type CourseLanguage = (typeof COURSE_LANGUAGES)[number];

/**
 * Değerlendirme kriterleri. Hepsi 1-7 arası, 7 basamaklı adlandırılmış ölçek ve hepsi isteğe bağlı (boş kriter
 * ortalamaya girmez). Gruplar formda ve özetlerde bu sırayla gösterilir.
 */
export const COURSE_CRITERIA = [
	'difficulty',
	'workload',
	'teachingValue',
	'practicalValue',
	'enjoyment',
	'materials',
	'organization'
] as const;
export const EXAM_CRITERIA = [
	'examAlignment',
	'examRepetition',
	'gradingFairness',
	'gradingGenerosity'
] as const;
export const INSTRUCTOR_CRITERIA = [
	'instructorClarity',
	'instructorAttitude',
	'instructorExpertise',
	'instructorAvailability',
	'instructorLanguage'
] as const;
export const GENERAL_CRITERIA = ['recommend'] as const;
export const CRITERIA = [
	...COURSE_CRITERIA,
	...EXAM_CRITERIA,
	...INSTRUCTOR_CRITERIA,
	...GENERAL_CRITERIA
] as const;
export type Criterion = (typeof CRITERIA)[number];

export const CRITERION_GROUPS = [
	{ id: 'course', criteria: COURSE_CRITERIA },
	{ id: 'exam', criteria: EXAM_CRITERIA },
	{ id: 'instructor', criteria: INSTRUCTOR_CRITERIA },
	{ id: 'general', criteria: GENERAL_CRITERIA }
] as const;
export type CriterionGroup = (typeof CRITERION_GROUPS)[number]['id'];

/** Formda her zaman açık olan kriterler; diğerleri "Daha fazla ayrıntı" altında. */
export const CORE_CRITERIA: readonly Criterion[] = [
	'difficulty',
	'workload',
	'teachingValue',
	'examAlignment',
	'gradingGenerosity',
	'instructorClarity',
	'instructorAttitude',
	'instructorLanguage',
	'recommend'
];

/** İyi/kötü yönü olmayan ölçekler: özetlerde nötr renkle gösterilir. */
export const NEUTRAL_CRITERIA: readonly Criterion[] = [
	'difficulty',
	'workload',
	'examRepetition',
	'gradingGenerosity'
];

/** Tek seçimli isteğe bağlı sorular. */
export const DELIVERY_LANGUAGES = ['tr', 'en', 'mixed', 'alternating', 'other'] as const;
/** Yoklama: hiç yoktan katıya doğru sıralı; `other` en sonda. */
export const ATTENDANCE = [
	'none',
	'notEnforced',
	'veryLenient',
	'lenient',
	'moderate',
	'firm',
	'strict',
	'other'
] as const;
export const WEEKLY_HOURS = ['h0to2', 'h2to4', 'h4to7', 'h7to10', 'h10plus'] as const;
export const PARTICIPATION = ['almostNone', 'lessThanHalf', 'moreThanHalf', 'almostAll'] as const;
export const CHOICES = {
	deliveryLanguage: DELIVERY_LANGUAGES,
	attendance: ATTENDANCE,
	weeklyHours: WEEKLY_HOURS,
	participation: PARTICIPATION
} as const;
export type ChoiceField = keyof typeof CHOICES;
export type ChoiceValue<F extends ChoiceField> = (typeof CHOICES)[F][number];
export const CHOICE_FIELDS = Object.keys(CHOICES) as ChoiceField[];

/** Evet / Hayır soruları (boş = bilmiyorum). `curve` eski kayıtlarda 'unknown' da olabilir. */
export const FACT_GROUPS = [
	{
		id: 'exams',
		facts: [
			'midterm',
			'final',
			'quiz',
			'homework',
			'project',
			'presentation',
			'groupWork',
			'lab',
			'openBook',
			'onlineExams',
			'curve',
			'attendanceGraded'
		]
	},
	{ id: 'delivery', facts: ['recordings', 'onlineHybrid'] },
	{ id: 'materials', facts: ['slidesShared', 'textbookRequired', 'pastExams', 'examsShown'] }
] as const;
export type Fact = (typeof FACT_GROUPS)[number]['facts'][number];
export const FACTS = FACT_GROUPS.flatMap((g) => g.facts) as Fact[];
export const FACT_ANSWERS = ['yes', 'no'] as const;
export type FactAnswer = (typeof FACT_ANSWERS)[number];

export const SCALE_MIN = 1;
export const SCALE_MAX = 7;

/** Ders listesinde özet puan göstermek için gereken en az değerlendirme sayısı. */
export const MIN_REVIEWS_FOR_SUMMARY = 3;

/** Bu kadar bildirim alan değerlendirme otomatik gizlenir. */
export const REPORT_HIDE_THRESHOLD = 3;

export const COMMENT_MAX_LENGTH = 3000;

/** Geri bildirim türleri: hata, içerik şikayeti / kaldırma talebi, öneri, diğer */
export const FEEDBACK_KINDS = ['bug', 'content', 'suggestion', 'other'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export const FEEDBACK_MAX_LENGTH = 3000;
/** Yoklamada "Diğer" seçilince yazılan kısa açıklama */
export const ATTENDANCE_OTHER_MAX_LENGTH = 200;
export const MAX_ATTEMPTS = 5;

/** `hidden`: veri hazır ama admin dışında görünmez; admin panelinden açılır. */
export const UNIVERSITY_STATUSES = ['active', 'hidden'] as const;
export type UniversityStatus = (typeof UNIVERSITY_STATUSES)[number];
