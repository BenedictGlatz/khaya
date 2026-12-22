import React from 'react';
import { render } from '@testing-library/react-native';
import DropWater from './DropWater.web';
import { DROP, levelY } from './dropShape';

type ReactTestInstance = ReturnType<typeof render>['UNSAFE_root'];

const byType = (root: ReactTestInstance, type: string): ReactTestInstance[] => root.findAll((node: ReactTestInstance) => String(node.type) === type);

describe('DropWater (web)', () => {
    it('keeps the water inside the drop: the waves are clipped to its outline (#374)', () => {
        const { UNSAFE_root } = render(<DropWater fill={0.5} riseMs={350} color="#B5E550" background="#1F1D1A" />);
        const [clip] = byType(UNSAFE_root, 'clipPath');
        expect(byType(clip as ReactTestInstance, 'path')[0]?.props.d).toBe(DROP);
        const clipped = byType(UNSAFE_root, 'g').find((group: ReactTestInstance) => group.props.clipPath === `url(#${clip?.props.id})`);
        const level = byType(clipped as ReactTestInstance, 'g').find((group: ReactTestInstance) => group.props['data-testid'] === 'water-level');
        expect(level?.props.style.transform).toBe(`translateY(${levelY(0.5)}px)`);
    });
});

describe('levelY', () => {
    it('rises from below the bottom to above the tip', () => {
        expect(levelY(0)).toBeGreaterThan(120);
        expect(levelY(0.5)).toBe(64);
        expect(levelY(1)).toBeLessThan(8);
        expect(levelY(2)).toBe(levelY(1));
    });
});
