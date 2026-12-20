import { pairedDiff, passAtK, passHatK, t975, verdict } from '../src/stats';

describe('stats', () => {
  it('paired difference matches a hand calculation', () => {
    // differences: 0.2, 0, 0.4, 0.2 -> mean 0.2, sd 0.1633, t(3)=3.182
    const r = pairedDiff([0.4, 0.6, 0.2, 0.5], [0.6, 0.6, 0.6, 0.7]);
    expect(r.mean).toBeCloseTo(0.2, 10);
    expect(r.high - r.mean).toBeCloseTo((3.182 * 0.163299) / 2, 4);
    expect(verdict(r)).toBe('no clear difference');
  });

  it('calls a consistent gain better and a consistent loss worse', () => {
    expect(verdict(pairedDiff([0.1, 0.2, 0.3, 0.4], [0.3, 0.4, 0.5, 0.6]))).toBe('better');
    expect(verdict(pairedDiff([0.3, 0.4, 0.5, 0.6], [0.1, 0.2, 0.3, 0.4]))).toBe('worse');
  });

  it('pass@k and pass^k match their definitions', () => {
    // 3 of 4 trials succeed. Any 2 chosen trials: 6 pairs, 3 all-success, 6 with at least one.
    expect(passHatK(4, 3, 2)).toBeCloseTo(3 / 6);
    expect(passAtK(4, 3, 2)).toBeCloseTo(1);
    expect(passHatK(4, 0, 1)).toBe(0);
  });

  it('uses t quantiles for small samples', () => {
    expect(t975(19)).toBe(2.093);
    expect(t975(200)).toBeCloseTo(1.97, 2);
  });
});
