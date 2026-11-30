/**
 * Nearest-neighbor stop ordering (requirement-v1 §4, R4, R5).
 *
 * matrix[i][j] = road distance in meters FROM i TO j (directional); null = no route.
 * Index 0 is the warehouse; 1..n are stops in the order the user added them.
 */
export type DistanceMatrix = ReadonlyArray<ReadonlyArray<number | null>>;

export interface NearestNeighborResult {
  /** Matrix indexes of stops in visiting order (warehouse excluded). */
  order: number[];
  /** One entry per leg, including the final return to the warehouse. */
  legsMeters: number[];
  totalMeters: number;
}

export class NoRouteError extends Error {
  constructor(
    message: string,
    readonly fromIndex: number,
    readonly toIndex: number | null,
  ) {
    super(message);
    this.name = 'NoRouteError';
  }
}

const WAREHOUSE = 0;

export function nearestNeighbor(matrix: DistanceMatrix): NearestNeighborResult {
  const size = matrix.length;
  if (size < 2) throw new RangeError('matrix must contain the warehouse and at least one stop');
  for (const row of matrix) {
    if (row.length !== size) throw new RangeError('matrix must be square');
  }

  const unvisited = new Set<number>();
  for (let i = 1; i < size; i++) unvisited.add(i);

  const order: number[] = [];
  const legsMeters: number[] = [];
  let current = WAREHOUSE;

  while (unvisited.size > 0) {
    const next = closestUnvisited(matrix, current, unvisited);
    if (next === null) {
      // No direct road from here. A stop may still be reachable later from another stop,
      // but greedy order requires a next hop now — report which stops are stuck.
      const stuck = [...unvisited].filter((s) => !reachableFromAny(matrix, s, s));
      const target = stuck[0] ?? [...unvisited][0]!;
      throw new NoRouteError(`no route to stop ${target} from point ${current}`, current, target);
    }
    order.push(next.index);
    legsMeters.push(next.meters);
    unvisited.delete(next.index);
    current = next.index;
  }

  const back = matrix[current]![WAREHOUSE];
  if (back == null) {
    throw new NoRouteError(`no route from stop ${current} back to the warehouse`, current, WAREHOUSE);
  }
  legsMeters.push(back);

  return { order, legsMeters, totalMeters: legsMeters.reduce((sum, m) => sum + m, 0) };
}

function closestUnvisited(
  matrix: DistanceMatrix,
  from: number,
  unvisited: ReadonlySet<number>,
): { index: number; meters: number } | null {
  let best: { index: number; meters: number } | null = null;
  // Iterating in ascending index order with strict "<" makes ties go to the stop added first.
  for (let to = 1; to < matrix.length; to++) {
    if (!unvisited.has(to)) continue;
    const meters = matrix[from]![to];
    if (meters == null) continue;
    if (best === null || meters < best.meters) best = { index: to, meters };
  }
  return best;
}

function reachableFromAny(matrix: DistanceMatrix, to: number, exclude: number): boolean {
  return matrix.some((row, from) => from !== exclude && row[to] != null);
}
