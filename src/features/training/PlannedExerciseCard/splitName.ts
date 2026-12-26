/**
 * An exercise's name and what stands in brackets at its end, to show that below: "Bench press (barbell)".
 * @param name - The whole name
 * @returns The name before the brackets, and what is in them if anything
 */
export const splitName = (name: string): { title: string; detail?: string } => {
    const match = /^(.+?)\s*\(([^()]+)\)$/.exec(name);
    return match?.[1] && match[2] ? { title: match[1], detail: match[2] } : { title: name };
};
