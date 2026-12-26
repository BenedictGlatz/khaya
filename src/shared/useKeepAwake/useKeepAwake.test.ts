/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useKeepAwake } from './useKeepAwake.web';

// React's act() needs to know it runs in a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const Awake = ({ isOn }: { isOn: boolean }) => {
    useKeepAwake(isOn);
    return null;
};
const show = () => {
    const root = createRoot(document.createElement('div'));
    return { render: (isOn: boolean) => act(async () => root.render(createElement(Awake, { isOn }))), unmount: () => act(async () => root.unmount()) };
};
const setWakeLock = (value: unknown): void => { Object.defineProperty(navigator, 'wakeLock', { value, configurable: true }); };

afterEach(() => { Reflect.deleteProperty(navigator, 'wakeLock'); });

describe('useKeepAwake (web)', () => {
    it('keeps the screen on while it is on, and asks again after the page was left', async () => {
        const release = jest.fn(async () => undefined);
        const request = jest.fn(async () => ({ release }));
        setWakeLock({ request });
        const page = show();
        await page.render(false);
        expect(request).not.toHaveBeenCalled();
        await page.render(true);
        expect(request).toHaveBeenCalledTimes(1);
        await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
        expect(request).toHaveBeenCalledTimes(2);
        await page.render(false);
        expect(release).toHaveBeenCalled();
    });

    it('says nothing when the browser refuses or cannot', async () => {
        setWakeLock({ request: jest.fn(async () => { throw new Error('low battery'); }) });
        const refused = show();
        await refused.render(true);
        await refused.unmount();
        Reflect.deleteProperty(navigator, 'wakeLock');
        await show().render(true);
    });
});
