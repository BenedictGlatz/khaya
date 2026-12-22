import React from 'react';
import { render } from '@testing-library/react-native';
import WebBreathing from './Breathing.web';

let mockReducedMotion = false;
jest.mock('@shared/useReducedMotion', () => ({ useReducedMotion: () => mockReducedMotion }));

describe('Breathing on the web', () => {
    const cancel = jest.fn();
    const animate = jest.fn(() => ({ cancel }));
    beforeEach(() => {
        jest.clearAllMocks();
        mockReducedMotion = false;
    });

    // The browser's element is stood in for by one that only knows animate().
    const draw = () => render(
        <WebBreathing width={300} height={100} feet={{ x: 80, y: 70 }}>{null}</WebBreathing>,
        { createNodeMock: () => ({ animate }) },
    );

    it('lets the browser move it for as long as its page is shown, about its feet', () => {
        const { UNSAFE_root, unmount } = draw();
        expect(animate).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ iterations: Infinity, direction: 'alternate' }));
        expect(UNSAFE_root.findByType('div').props.style.transformOrigin).toBe('80px 70px');
        unmount();
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it('keeps still with less motion asked for', () => {
        mockReducedMotion = true;
        draw();
        expect(animate).not.toHaveBeenCalled();
    });
});
