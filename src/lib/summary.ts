import {
	ATTENDANCE,
	CRITERIA,
	DELIVERY_LANGUAGES,
	FACTS,
	SCALE_MAX,
	type Criterion,
	type CurveAnswer,
	type Fact,
	type Outcome
} from './constants';

export type Ratings = Record<Criterion, number | null>;

export interface CriterionSummary {
	n: number;
	/** Ortalama (1-7) */
	average: number | null;
	/** Ortalamanın yuvarlanmış hali, etiket göstermek için (1-7) */
	level: number | null;
	/** distribution[i] = (i+1) puanını veren kişi sayısı */
	distribution: number[];
}

export interface ReviewSummary {
	n: number;
	criteria: Record<Criterion, CriterionSummary>;
	classAverage: { n: number; average: number | null };
	/** Evet / hayır sayıları ('unknown' ve boş sayılmaz) */
	facts: Record<Fact, { yes: number; no: number }>;
	deliveryLanguage: Record<(typeof DELIVERY_LANGUAGES)[number], number>;
	attendance: Record<(typeof ATTENDANCE)[number], number>;
	outcomes: Record<Outcome, number>;
}

interface SummarizableReview
	extends Partial<Ratings>, Partial<Record<Exclude<Fact, 'curve'>, string | null>> {
	classAverage: number | null;
	curve: CurveAnswer | null;
	outcome: Outcome | null;
	deliveryLanguage?: string | null;
	attendance?: string | null;
}

const zeros = <K extends string>(keys: readonly K[]) =>
	Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;

/** En çok seçilen değer (eşitlikte sıradaki ilk); hiç cevap yoksa null. */
export function mostCommon<K extends string>(counts: Record<K, number>): K | null {
	let best: K | null = null;
	for (const [k, n] of Object.entries(counts) as [K, number][]) {
		if (n > 0 && (best === null || n > counts[best])) best = k;
	}
	return best;
}

export function summarizeCriterion(values: number[]): CriterionSummary {
	const distribution = Array.from({ length: SCALE_MAX }, () => 0);
	for (const v of values) if (v >= 1 && v <= SCALE_MAX) distribution[v - 1]++;
	const n = values.length;
	const average = n ? values.reduce((a, b) => a + b, 0) / n : null;
	return { n, average, level: average === null ? null : Math.round(average), distribution };
}

export function summarizeReviews(reviews: SummarizableReview[]): ReviewSummary {
	const criteria = Object.fromEntries(
		CRITERIA.map((c) => [
			c,
			summarizeCriterion(reviews.map((r) => r[c]).filter((v): v is number => typeof v === 'number'))
		])
	) as Record<Criterion, CriterionSummary>;

	const averages = reviews.map((r) => r.classAverage).filter((v): v is number => v !== null);
	const facts = Object.fromEntries(FACTS.map((f) => [f, { yes: 0, no: 0 }])) as Record<
		Fact,
		{ yes: number; no: number }
	>;
	const deliveryLanguage = zeros(DELIVERY_LANGUAGES);
	const attendance = zeros(ATTENDANCE);
	const outcomes: Record<Outcome, number> = { passed: 0, failed: 0, dropped: 0, ongoing: 0 };
	for (const r of reviews) {
		for (const f of FACTS) {
			const v = (r as unknown as Record<Fact, string | null | undefined>)[f];
			if (v === 'yes' || v === 'no') facts[f][v]++;
		}
		if (r.deliveryLanguage && r.deliveryLanguage in deliveryLanguage)
			deliveryLanguage[r.deliveryLanguage as keyof typeof deliveryLanguage]++;
		if (r.attendance && r.attendance in attendance)
			attendance[r.attendance as keyof typeof attendance]++;
		if (r.outcome) outcomes[r.outcome]++;
	}

	return {
		n: reviews.length,
		criteria,
		classAverage: {
			n: averages.length,
			average: averages.length ? averages.reduce((a, b) => a + b, 0) / averages.length : null
		},
		facts,
		deliveryLanguage,
		attendance,
		outcomes
	};
}
