import { describe, expect, it } from 'vitest';
import { mostCommon, summarizeCriterion, summarizeReviews } from './summary';

describe('summary', () => {
	it('summarizes one criterion', () => {
		const s = summarizeCriterion([1, 7, 7, 4]);
		expect(s.n).toBe(4);
		expect(s.average).toBe(4.75);
		expect(s.level).toBe(5);
		expect(s.distribution).toEqual([1, 0, 0, 1, 0, 0, 2]);
	});

	it('handles empty input', () => {
		const s = summarizeReviews([]);
		expect(s.n).toBe(0);
		expect(s.criteria.difficulty.average).toBeNull();
		expect(s.classAverage.average).toBeNull();
	});

	it('summarizes optional fields', () => {
		const base = {
			difficulty: 4,
			workload: 4,
			teachingValue: 4,
			instructorClarity: 4,
			instructorAttitude: 4,
			instructorExpertise: 4
		};
		const s = summarizeReviews([
			{ ...base, classAverage: 50, curve: 'yes', outcome: 'passed' },
			{ ...base, classAverage: null, curve: null, outcome: 'dropped' },
			{ ...base, classAverage: 70, curve: 'yes', outcome: null }
		]);
		expect(s.classAverage).toEqual({ n: 2, average: 60 });
		expect(s.facts.curve).toEqual({ yes: 2, no: 0 });
		expect(s.outcomes).toEqual({ passed: 1, failed: 0, dropped: 1, ongoing: 0 });
	});

	it('ignores skipped ratings', () => {
		const base = {
			difficulty: 4,
			workload: null,
			teachingValue: 6,
			instructorClarity: null,
			instructorAttitude: null,
			instructorExpertise: null,
			classAverage: null,
			curve: null,
			outcome: null
		};
		const s = summarizeReviews([base, { ...base, difficulty: 6, teachingValue: null }]);
		expect(s.n).toBe(2);
		expect(s.criteria.difficulty.n).toBe(2);
		expect(s.criteria.difficulty.average).toBe(5);
		expect(s.criteria.workload.n).toBe(0);
		expect(s.criteria.workload.average).toBeNull();
		expect(s.criteria.teachingValue.n).toBe(1);
	});

	it('counts yes/no facts and choices, ignoring unknown', () => {
		const s = summarizeReviews([
			{
				classAverage: null,
				curve: 'unknown',
				outcome: null,
				midterm: 'yes',
				deliveryLanguage: 'tr',
				attendance: 'strict'
			},
			{
				classAverage: null,
				curve: 'no',
				outcome: null,
				midterm: 'yes',
				deliveryLanguage: 'tr',
				attendance: 'lenient'
			},
			{
				classAverage: null,
				curve: null,
				outcome: null,
				midterm: 'no',
				deliveryLanguage: 'en',
				recommend: 6
			}
		]);
		expect(s.facts.midterm).toEqual({ yes: 2, no: 1 });
		expect(s.facts.curve).toEqual({ yes: 0, no: 1 });
		expect(s.facts.quiz).toEqual({ yes: 0, no: 0 });
		expect(mostCommon(s.deliveryLanguage)).toBe('tr');
		expect(s.attendance.strict).toBe(1);
		expect(s.criteria.recommend).toMatchObject({ n: 1, level: 6 });
		expect(mostCommon(s.attendance)).toBe('lenient');
	});
});
