import type { Dish } from '@core/storage/types';
import { groupDishesByMeal } from './dishGroups';

const dish = (id: number): Dish => ({ id, name: `Dish ${id}` } as Dish);

describe('groupDishesByMeal', () => {
    it('groups in the order of the day, never planned dishes last, empty groups left out', () => {
        const usual = new Map([[1, 'dinner' as const], [2, 'breakfast' as const], [4, 'dinner' as const]]);
        const groups = groupDishesByMeal([dish(1), dish(2), dish(3), dish(4)], usual);
        expect(groups.map(group => group.key)).toEqual(['breakfast', 'dinner', 'unplanned']);
        expect(groups[1]?.dishes.map(item => item.id)).toEqual([1, 4]);
    });
});
