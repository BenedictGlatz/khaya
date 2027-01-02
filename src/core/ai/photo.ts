// A photo for the AI (#559): taken or chosen through the browser's own picker, and made small before it is sent.
// Drawing it anew also leaves out what a camera writes into the file, such as the place. Only in the browser.

/** What came of picking: the photo as a data address, null when the user chose none, or that it could not be read. */
export type PickedPhoto = { photo: string } | { photo: null; isUnreadable: boolean };

// Enough to tell food and read a label; each further pixel is paid for.
const LONGEST_SIDE = 1024;
const QUALITY = 0.8;

const shrink = async (file: File): Promise<string> => {
    const address = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = address;
        await image.decode();
        const scale = Math.min(1, LONGEST_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.naturalWidth * scale);
        canvas.height = Math.round(image.naturalHeight * scale);
        const pen = canvas.getContext('2d');
        if (!pen) throw new Error('No canvas.');
        pen.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', QUALITY);
    } finally {
        URL.revokeObjectURL(address);
    }
};

/**
 * Lets the user take or choose a photo. Called straight from a tap, as the browser asks for.
 * @returns The photo, made small, or why there is none
 */
export const pickPhoto = (): Promise<PickedPhoto> => new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    const finish = (picked: PickedPhoto): void => {
        input.remove();
        resolve(picked);
    };
    input.addEventListener('cancel', () => finish({ photo: null, isUnreadable: false }));
    input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return finish({ photo: null, isUnreadable: false });
        shrink(file).then(photo => finish({ photo }), () => finish({ photo: null, isUnreadable: true }));
    });
    // iOS opens the picker only for a field that is in the page.
    document.body.append(input);
    input.click();
});
