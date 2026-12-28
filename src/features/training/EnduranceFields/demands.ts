import { BODY_PARTS, MUSCLES_OF_PART } from '@core/training';
import type { BodyPart, Demand, Muscle, MuscleDemands } from '@core/training';

// Of the other leg muscles endurance demands the calves; they are also what the figure shows there.
const chosenIn = (part: BodyPart): readonly Muscle[] => (part === 'otherLegs' ? ['calves'] : MUSCLES_OF_PART[part]);

/**
 * How much a body part is demanded: as much as its most demanded muscle.
 * @param demands - The muscles' demands
 * @param part - The body part
 * @returns The demand, or undefined for none
 */
export const demandOf = (demands: MuscleDemands, part: BodyPart): Demand | undefined => {
    const all = MUSCLES_OF_PART[part].map(muscle => demands[muscle]);
    return all.includes('strong') ? 'strong' : all.find(Boolean);
};

/**
 * The demands after a tap on a body part: from none to some, on to strong, and back to none.
 * @param demands - The muscles' demands
 * @param part - The body part tapped
 * @returns New demands
 */
export const withNextDemand = (demands: MuscleDemands, part: BodyPart): MuscleDemands => {
    const before = demandOf(demands, part);
    const others = Object.fromEntries(Object.entries(demands).filter(([muscle]) => !MUSCLES_OF_PART[part].includes(muscle as Muscle))) as MuscleDemands;
    if (before === 'strong') return others;
    const next: Demand = before === 'some' ? 'strong' : 'some';
    return { ...others, ...Object.fromEntries(chosenIn(part).map(muscle => [muscle, next])) };
};

/**
 * The body parts that are demanded, the strongly demanded first.
 * @param demands - The muscles' demands
 * @returns The parts, each with a muscle to name it by
 */
export const demandedParts = (demands: MuscleDemands): { part: BodyPart; muscle: Muscle; demand: Demand }[] =>
    BODY_PARTS.flatMap(part => {
        const demand = demandOf(demands, part);
        const muscle = MUSCLES_OF_PART[part].find(one => demands[one] === demand);
        return demand && muscle ? [{ part, muscle, demand }] : [];
    }).sort((a, b) => Number(b.demand === 'strong') - Number(a.demand === 'strong'));
