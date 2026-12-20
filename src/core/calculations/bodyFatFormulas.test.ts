import { jacksonPollockBodyFat, navyBodyFat } from './bodyFatFormulas';

describe('navyBodyFat', () => {
    it('works it out from height, neck and waist for men, and the hip for women', () => {
        expect(navyBodyFat({ height: 180, neck: 38, waist: 85 }, 'M')).toBe(16.1);
        expect(navyBodyFat({ height: 165, neck: 33, waist: 75, hip: 98 }, 'F')).toBe(28.4);
    });

    it('gives nothing while a measurement is missing or does not fit a body', () => {
        expect(navyBodyFat({ height: 165, neck: 33, waist: 75 }, 'F')).toBeNull();
        expect(navyBodyFat({ height: 180, neck: 40, waist: 38 }, 'M')).toBeNull();
        expect(navyBodyFat({ height: 0, neck: 38, waist: 85 }, 'M')).toBeNull();
    });
});

describe('jacksonPollockBodyFat', () => {
    it('works it out from three skinfolds and the age', () => {
        expect(jacksonPollockBodyFat({ chest: 12, abdomen: 22, thigh: 16 }, 'threeSites', 'M', 30)).toBe(15.1);
        expect(jacksonPollockBodyFat({ triceps: 18, suprailiac: 15, thigh: 25 }, 'threeSites', 'F', 30)).toBe(23.5);
    });

    it('works it out from seven skinfolds', () => {
        const seven = { chest: 10, midaxillary: 12, triceps: 10, subscapular: 14, abdomen: 20, suprailiac: 14, thigh: 15 };
        expect(jacksonPollockBodyFat(seven, 'sevenSites', 'M', 30)).toBe(13.9);
    });

    it('gives nothing while a skinfold is missing', () => {
        expect(jacksonPollockBodyFat({ chest: 12, abdomen: 22 }, 'threeSites', 'M', 30)).toBeNull();
    });
});
