import { choiceOffset, choiceOutline } from './choiceOutline';

const outline = { x: 15, y: 100, right: 365, height: 246, offset: 0 };

describe('choiceOutline', () => {
    it('joins the key and the choice, down from the upper edge of the key', () => {
        const path = choiceOutline(outline);
        expect(path.startsWith('M31 100H343A22 22 0 0 1 365 122V324')).toBe(true);
        // One fillet, below the key.
        expect(path.match(/A12 12 0 0 0/g)).toHaveLength(1);
        expect(path).toContain('A12 12 0 0 0 57 146');
        expect(path.endsWith('Z')).toBe(true);
    });

    it('reaches up for the last days, with its lower edge at that of the key', () => {
        const path = choiceOutline({ ...outline, y: 300, offset: 200 });
        expect(path.startsWith('M31 300H57A12 12 0 0 0 69 288V122A22 22 0 0 1 91 100H343')).toBe(true);
        expect(path).toContain('A22 22 0 0 1 343 346H31');
    });

    it('has a fillet above and below the key in between', () => {
        expect(choiceOutline({ ...outline, y: 200, offset: 80 }).match(/A12 12 0 0 0/g)).toHaveLength(2);
    });
});

describe('choiceOffset', () => {
    const sight = { top: 0, bottom: 500 };

    it('goes down while there is room, and all the way up for the last days', () => {
        expect(choiceOffset(120, 246, sight)).toBe(0);
        expect(choiceOffset(430, 246, sight)).toBe(200);
        expect(choiceOffset(430, 246, null)).toBe(0);
    });

    it('goes up only as far as needed where neither fits, and leaves room for the corners', () => {
        expect(choiceOffset(200, 400, sight)).toBe(100);
        expect(choiceOffset(150, 360, sight)).toBe(34);
        // Higher than all that is in sight: from its upper edge on.
        expect(choiceOffset(200, 700, sight)).toBe(200);
        expect(choiceOffset(20, 700, sight)).toBe(0);
    });
});
