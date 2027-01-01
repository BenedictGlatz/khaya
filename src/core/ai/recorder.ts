// Records what the user says until they have finished (#559). Only in the browser: the native app has no
// microphone access so far, and says 'unsupported'.
import { createSpeechEnd } from './speechEnd';

/** What came of a recording. */
export type Recording = { ok: true; audio: Blob } | { ok: false; problem: 'nothing' | 'denied' | 'unsupported' | 'cancelled' };

const LOOK_EVERY_MS = 60;
const SAMPLES = 1024;
// Before iOS 17 there is none; elsewhere it is missing too.
type AudioSession = { type: string };

const levelOf = (analyser: AnalyserNode, samples: Float32Array<ArrayBuffer>): number => {
    analyser.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
};

/**
 * Records until it is quiet again. Called straight from the tap, as the browser asks for.
 * @param signal - Cancels the recording; nothing of it is kept
 * @returns The recording, or why there is none
 */
export const recordSpeech = async (signal: AbortSignal): Promise<Recording> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined' || typeof AudioContext === 'undefined') {
        return { ok: false, problem: 'unsupported' };
    }
    const context = new AudioContext();
    // An iPhone gives a page either its speaker or, like this, the microphone too.
    const session = (navigator as Navigator & { audioSession?: AudioSession }).audioSession;
    const sessionType = session?.type;
    if (session) session.type = 'play-and-record';
    let stream: MediaStream | null = null;
    try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        if (signal.aborted) return { ok: false, problem: 'cancelled' };
        await context.resume();
        const analyser = context.createAnalyser();
        analyser.fftSize = SAMPLES;
        context.createMediaStreamSource(stream).connect(analyser);
        return await recordUntilQuiet(stream, analyser, signal);
    } catch (error) {
        const isDenied = error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError');
        return { ok: false, problem: isDenied ? 'denied' : 'unsupported' };
    } finally {
        // The red dot of the microphone goes out at once.
        stream?.getTracks().forEach(track => track.stop());
        void context.close().catch(() => undefined);
        if (session && sessionType !== undefined) session.type = sessionType;
    }
};

const recordUntilQuiet = (stream: MediaStream, analyser: AnalyserNode, signal: AbortSignal): Promise<Recording> => new Promise(resolve => {
    const recorder = new MediaRecorder(stream);
    const pieces: Blob[] = [];
    const samples = new Float32Array(analyser.fftSize);
    const hear = createSpeechEnd();
    const startedAt = Date.now();
    let problem: 'nothing' | 'cancelled' | 'unsupported' | null = null;

    const stop = (why: typeof problem): void => {
        problem = why;
        clearInterval(timer);
        signal.removeEventListener('abort', handleCancel);
        if (recorder.state !== 'inactive') recorder.stop();
    };
    const handleCancel = (): void => stop('cancelled');
    const timer = setInterval(() => {
        const state = hear(levelOf(analyser, samples), Date.now() - startedAt);
        if (state !== 'goOn') stop(state === 'nothing' ? 'nothing' : null);
    }, LOOK_EVERY_MS);

    signal.addEventListener('abort', handleCancel);
    recorder.ondataavailable = event => { if (event.data.size > 0) pieces.push(event.data); };
    recorder.onerror = () => stop('unsupported');
    recorder.onstop = () => {
        clearInterval(timer);
        resolve(problem ? { ok: false, problem } : { ok: true, audio: new Blob(pieces, { type: recorder.mimeType }) });
    };
    recorder.start();
});
