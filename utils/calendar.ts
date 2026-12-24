// The year as a grid of days in greens, like a contribution graph: shared by the slide and its share image.

/** A silent day, then four steps of green from few messages to many. Each step is clearly darker than the one before, so they are told apart without colour too. */
export const CAL_COLORS = ['#e8e3d8', '#9ad6a4', '#5cb772', '#2c8547', '#12502b'];

/**
 * How green each day is: 0 for a silent day, 1 to 4 for the rest. The steps are quarters of the days with messages,
 * not shares of the busiest day, so one huge day does not leave the whole year pale. The busiest day is always a 4.
 */
export const calLevels = (counts: number[]): number[] => {
  const active = counts.filter(n => n > 0).sort((x, y) => x - y);
  const max = active[active.length - 1];
  const cut = [0.25, 0.5, 0.75].map(q => active[Math.ceil(q * active.length) - 1]);
  return counts.map(n => (n <= 0 ? 0 : n === max ? 4 : 1 + cut.filter(c => n > c).length));
};

export interface CalMonth { key: string; label: string; /** Empty cells before the first day, so the columns are weekdays. */ lead: number; /** Indexes into the counts. */ days: number[] }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const calMonths = (start: Date, length: number): CalMonth[] => {
  const out: CalMonth[] = [];
  for (let i = 0; i < length; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    let m = out[out.length - 1];
    if (!m || m.key !== key) {
      const first = new Date(d.getFullYear(), d.getMonth(), 1);
      m = { key, label: MONTHS[d.getMonth()], lead: first.getDay() + (d.getDate() - 1), days: [] };
      out.push(m);
    }
    m.days.push(i);
  }
  return out;
};
