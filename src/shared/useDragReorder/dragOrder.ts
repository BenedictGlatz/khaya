/**
 * The arithmetic of dragging a row to another place, free of React.
 */

/**
 * The place a dragged row is at: the one whose centre is nearest the finger.
 * @param centers - The centre of each place, top to bottom, when the drag began
 * @param startPlace - The place the row was picked up from
 * @param movedBy - How far the finger moved down since then (negative: up)
 * @returns The index of the nearest place
 */
export const nearestPlace = (centers: readonly number[], startPlace: number, movedBy: number): number => {
    const fingerY = (centers[startPlace] ?? 0) + movedBy;
    let nearest = 0;
    centers.forEach((center, place) => {
        if (Math.abs(center - fingerY) < Math.abs((centers[nearest] ?? 0) - fingerY)) nearest = place;
    });
    return nearest;
};

/**
 * The rows' order to show while one is dragged: the dragged row taken out and
 * put in at its current place.
 * @param count - How many rows there are
 * @param draggedIndex - The dragged row, or null when none is
 * @param place - The dragged row's current place
 * @returns The rows' indexes, top to bottom
 */
export const dragOrder = (count: number, draggedIndex: number | null, place: number): number[] => {
    const order = Array.from({ length: count }, (_unused, index) => index);
    if (draggedIndex === null || draggedIndex >= count) return order;
    order.splice(draggedIndex, 1);
    order.splice(Math.min(place, order.length), 0, draggedIndex);
    return order;
};

/**
 * How far a row that is not dragged moves to make room: one place up when the
 * dragged row passed it going down, one place down when it passed it going up.
 * @param row - The row's place in the list
 * @param startPlace - The place the dragged row came from
 * @param place - The place the dragged row is at now
 * @param centers - The centre of each place, top to bottom
 * @returns The distance to move the row by (negative: up)
 */
export const roomShift = (row: number, startPlace: number, place: number, centers: readonly number[]): number => {
    const here = centers[row] ?? 0;
    if (startPlace < row && row <= place) return (centers[row - 1] ?? here) - here;
    if (place <= row && row < startPlace) return (centers[row + 1] ?? here) - here;
    return 0;
};
