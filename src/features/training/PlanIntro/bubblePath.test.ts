import { bubblePath } from './bubblePath';

describe('bubblePath', () => {
    it('is one closed piece whose tail ends at the mouth', () => {
        const path = bubblePath({ x: 23, y: 512, width: 344, height: 112, mouthX: 173, mouthY: 675 });
        expect(path.match(/M/g)).toHaveLength(1);
        expect(path.endsWith('Z')).toBe(true);
        expect(path).toContain('177 675');
        // The tail leaves the lower edge between the corners.
        expect(path).toContain('H247C');
    });
});
