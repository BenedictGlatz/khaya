import { scrollToShow } from './scrollToShow';

const margins = { top: 10, bottom: 80 };
const seen = { y: 100, height: 500 };

describe('scrollToShow', () => {
    it('leaves a card where it is that can be seen', () => {
        expect(scrollToShow({ y: 200, height: 250 }, seen, margins)).toBeNull();
    });

    it('scrolls just as far as it needs, down or up', () => {
        expect(scrollToShow({ y: 400, height: 250 }, seen, margins)).toBe(230);
        expect(scrollToShow({ y: 50, height: 250 }, seen, margins)).toBe(40);
        expect(scrollToShow({ y: 0, height: 250 }, seen, margins)).toBe(0);
    });

    it('shows the top of one higher than the page', () => {
        expect(scrollToShow({ y: 400, height: 600 }, seen, margins)).toBe(390);
        expect(scrollToShow({ y: 110, height: 600 }, seen, margins)).toBeNull();
    });
});
