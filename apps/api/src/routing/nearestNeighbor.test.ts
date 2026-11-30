import { describe, it, expect } from 'vitest';
import { nearestNeighbor, NoRouteError } from './nearestNeighbor';

/**
 * Contract under test (requirement-v1 §4, R4, R5):
 *
 *   nearestNeighbor(matrix: (number | null)[][]): {
 *     order: number[];       // matrix indexes of stops, in visiting order (warehouse excluded)
 *     legsMeters: number[];  // one per leg, including the final return to the warehouse
 *     totalMeters: number;   // sum of legsMeters
 *   }
 *
 * - matrix[i][j] = road distance in meters FROM i TO j (directional). null = no route.
 * - index 0 = warehouse. Indexes 1..n = stops in the order the user added them.
 * - From the current point, go to the unvisited stop with the smallest distance.
 *   Ties → the stop added first (lower index). The return leg never affects the order.
 */

const km = (n: number) => n * 1000;
const W = 0;

describe('nearestNeighbor', () => {
  it('TC-NN-01 matches the requirement example: warehouse → B → C → D → A → warehouse', () => {
    const A = 1, B = 2, C = 3, D = 4;
    const matrix = [
      //        W       A       B       C       D
      /* W */ [0,      km(5),  km(2),  km(8),  km(6)],
      /* A */ [km(5),  0,      km(4),  km(6),  km(5)],
      /* B */ [km(2),  km(4),  0,      km(3),  km(7)],
      /* C */ [km(8),  km(6),  km(3),  0,      km(2)],
      /* D */ [km(6),  km(5),  km(7),  km(2),  0],
    ];

    const result = nearestNeighbor(matrix);

    expect(result.order).toEqual([B, C, D, A]);
    expect(result.legsMeters).toEqual([km(2), km(3), km(2), km(5), km(5)]);
    expect(result.totalMeters).toBe(km(17));
  });

  it('TC-NN-02 single stop: out and back', () => {
    const matrix = [
      [0, 7400],
      [7900, 0],
    ];

    const result = nearestNeighbor(matrix);

    expect(result.order).toEqual([1]);
    expect(result.legsMeters).toEqual([7400, 7900]);
    expect(result.totalMeters).toBe(15300);
  });

  it('TC-NN-03 uses the distance FROM the current point (row), not TO it (column)', () => {
    // From W: stop 1 is closer (2 km vs 3 km).
    // Reading the column by mistake (1→W = 9 km, 2→W = 1 km) would pick stop 2.
    const matrix = [
      [0,     km(2), km(3)],
      [km(9), 0,     km(4)],
      [km(1), km(4), 0],
    ];

    expect(nearestNeighbor(matrix).order).toEqual([1, 2]);
  });

  it('TC-NN-04 tie → picks the stop that was added first', () => {
    const matrix = [
      [0,     km(4), km(4), km(9)],
      [km(4), 0,     km(3), km(3)],
      [km(4), km(3), 0,     km(3)],
      [km(9), km(3), km(3), 0],
    ];

    // W: 1 and 2 tie at 4 km → 1. From 1: 2 and 3 tie at 3 km → 2. Then 3.
    expect(nearestNeighbor(matrix).order).toEqual([1, 2, 3]);
  });

  it('TC-NN-05 is greedy: a far return leg does not change the order, only the total', () => {
    const matrix = [
      [0,      km(1), km(2)],
      [km(1),  0,     km(1)],
      [km(50), km(1), 0],
    ];

    const result = nearestNeighbor(matrix);

    // W→2→1→W would total 4 km, but R4 says nearest-from-previous only.
    expect(result.order).toEqual([1, 2]);
    expect(result.legsMeters).toEqual([km(1), km(1), km(50)]);
    expect(result.totalMeters).toBe(km(52));
  });

  it('TC-NN-06 five stops (R1 max): visits each stop exactly once, 6 legs, total = sum of legs', () => {
    const matrix = [
      [0,    1200, 5300, 2100, 8800, 4100],
      [1300, 0,    4700, 900,  7600, 3500],
      [5200, 4600, 0,    3900, 2800, 1700],
      [2000, 1000, 3800, 0,    6900, 2600],
      [8700, 7500, 2900, 7000, 0,    4400],
      [4000, 3400, 1800, 2700, 4300, 0],
    ];

    const result = nearestNeighbor(matrix);

    // W→1 (1.2) → 3 (0.9) → 5 (2.6) → 2 (1.8) → 4 (2.8) → W (8.7)
    expect(result.order).toEqual([1, 3, 5, 2, 4]);
    expect([...result.order].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(result.legsMeters).toEqual([1200, 900, 2600, 1800, 2800, 8700]);
    expect(result.totalMeters).toBe(result.legsMeters.reduce((a, b) => a + b, 0));
  });

  it('TC-NN-07 skips a pair with no route and reaches that stop from another point', () => {
    const matrix = [
      [0,     null,  km(5)],
      [km(4), 0,     km(3)],
      [km(5), km(3), 0],
    ];

    const result = nearestNeighbor(matrix);

    expect(result.order).toEqual([2, 1]);
    expect(result.legsMeters).toEqual([km(5), km(3), km(4)]);
  });

  it('TC-NN-08 throws NoRouteError when a stop cannot be reached from anywhere', () => {
    const matrix = [
      [0,     km(2), null],
      [km(2), 0,     null],
      [km(5), km(3), 0],
    ];

    expect(() => nearestNeighbor(matrix)).toThrow(NoRouteError);
    expect(() => nearestNeighbor(matrix)).toThrow(/2/);
  });

  it('TC-NN-09 throws NoRouteError when the last stop cannot return to the warehouse', () => {
    const matrix = [
      [0,    km(2)],
      [null, 0],
    ];

    expect(() => nearestNeighbor(matrix)).toThrow(NoRouteError);
  });

  it('TC-NN-10 rejects malformed input', () => {
    expect(() => nearestNeighbor([[0]])).toThrow(); // no stops
    expect(() => nearestNeighbor([])).toThrow(); // empty
    expect(() =>
      nearestNeighbor([
        [0, 1000, 2000],
        [1000, 0],
      ]),
    ).toThrow(); // not square
  });

  it('TC-NN-11 does not mutate the input matrix', () => {
    const matrix = [
      [0, km(3), km(1)],
      [km(3), 0, km(2)],
      [km(1), km(2), 0],
    ];
    const snapshot = structuredClone(matrix);

    nearestNeighbor(matrix);

    expect(matrix).toEqual(snapshot);
  });
});
