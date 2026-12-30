/** How far up the shaft a floor is: 0 is the ground, 1 is the winning floor. */
export function floorProgress(floor: number, winningFloor: number): number {
  return Math.min(Math.max(floor / winningFloor, 0), 1)
}

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500]

/** The floors to label: round numbers, always ending at the winning floor. */
export function floorMarks(winningFloor: number): number[] {
  const step =
    STEPS.find((size) => winningFloor / size <= 5) ?? Math.ceil(winningFloor / 5)
  const marks: number[] = []
  // Stop half a step early so the last label never touches the winning floor.
  for (let floor = 0; floor <= winningFloor - step / 2; floor += step) {
    marks.push(floor)
  }
  return [...marks, winningFloor]
}
