import { Alert, Platform } from 'react-native';
import { confirmAlert, messageAlert, setAlertPresenter } from './confirmAlert';

// Translation keys come back unchanged, so the test sees which keys are used.
jest.mock('@i18n/i18n', () => ({
    __esModule: true,
    default: { t: (key: string) => key },
}));

describe('confirmAlert', () => {
    const originalOS = Platform.OS;

    afterEach(() => {
        Platform.OS = originalOS;
        jest.restoreAllMocks();
    });

    it('labels the confirming native button as asked', () => {
        Platform.OS = 'ios';
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        confirmAlert('Title', 'Message', jest.fn(), 'Restore');
        const buttons = alertSpy.mock.calls[0]?.[2];
        expect(buttons?.[1]).toMatchObject({ text: 'Restore', style: 'destructive' });
    });

    it('shows a native alert with translated buttons', () => {
        Platform.OS = 'ios';
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const onConfirm = jest.fn();

        confirmAlert('Title', 'Message', onConfirm);

        expect(alertSpy).toHaveBeenCalledWith('Title', 'Message', [
            { text: 'common:cancel', style: 'cancel' },
            { text: 'common:delete', style: 'destructive', onPress: onConfirm },
        ]);
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it('uses window.confirm on web and confirms when the user accepts', () => {
        Platform.OS = 'web';
        const confirmSpy = jest.fn(() => true);
        Object.defineProperty(window, 'confirm', { value: confirmSpy, configurable: true });
        const onConfirm = jest.fn();

        confirmAlert('Title', 'Message', onConfirm);

        expect(confirmSpy).toHaveBeenCalledWith('Title\n\nMessage');
        expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('does nothing on web when the user cancels', () => {
        Platform.OS = 'web';
        Object.defineProperty(window, 'confirm', { value: jest.fn(() => false), configurable: true });
        const onConfirm = jest.fn();

        confirmAlert('Title', 'Message', onConfirm);

        expect(onConfirm).not.toHaveBeenCalled();
    });
});

describe('messageAlert', () => {
    const originalOS = Platform.OS;

    afterEach(() => {
        Platform.OS = originalOS;
        jest.restoreAllMocks();
    });

    it('shows a native alert on iOS and Android', () => {
        Platform.OS = 'android';
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

        messageAlert('Title', 'Message');

        expect(alertSpy).toHaveBeenCalledWith('Title', 'Message');
    });

    it('uses window.alert on web, where Alert.alert does nothing', () => {
        Platform.OS = 'web';
        const browserAlert = jest.fn();
        Object.defineProperty(window, 'alert', { value: browserAlert, configurable: true });

        messageAlert('Title', 'Message');

        expect(browserAlert).toHaveBeenCalledWith('Title\n\nMessage');
    });
});

describe('with the app dialog host', () => {
    afterEach(() => setAlertPresenter(null));

    it('hands a question to the host instead of the platform, a loss unless said otherwise', () => {
        const presenter = jest.fn();
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        setAlertPresenter(presenter);
        const onConfirm = jest.fn();

        confirmAlert('Title', 'Message', onConfirm);
        confirmAlert('Tick', 'All of it', onConfirm, 'Tick off', { danger: false, icon: 'check' });

        expect(alertSpy).not.toHaveBeenCalled();
        expect(presenter).toHaveBeenNthCalledWith(1, { title: 'Title', message: 'Message', onConfirm, confirmLabel: 'common:delete', danger: true, icon: undefined });
        expect(presenter).toHaveBeenNthCalledWith(2, { title: 'Tick', message: 'All of it', onConfirm, confirmLabel: 'Tick off', danger: false, icon: 'check' });
    });

    it('hands a message to the host with its icon', () => {
        const presenter = jest.fn();
        setAlertPresenter(presenter);
        messageAlert('Offline', 'No connection', 'offline');
        expect(presenter).toHaveBeenCalledWith({ title: 'Offline', message: 'No connection', danger: false, icon: 'offline' });
    });
});
