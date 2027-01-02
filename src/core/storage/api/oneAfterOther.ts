/**
 * Lets changes of one stored value wait for each other: each reads what the one before it wrote, so none undoes another.
 * @returns The function every change goes through; one that fails does not stop those after it
 */
export const oneAfterOther = (): (<Result>(change: () => Promise<Result>) => Promise<Result>) => {
    let lastChange: Promise<unknown> = Promise.resolve();
    return change => {
        const result = lastChange.then(change);
        lastChange = result.catch(() => undefined);
        return result;
    };
};
