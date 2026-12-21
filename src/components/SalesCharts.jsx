import { label } from './ui.jsx';
import { date, kobo, koboShort } from '../lib/format.js';

export const CATEGORY = {
  vehicles: 'Car sales',
  parts: 'Parts',
  mechanic_services: 'Mechanic services',
  haulage: 'Towing',
  insurance: 'Insurance',
};

const COLORS = ['var(--brand)', 'var(--orange)', 'var(--peach)', 'var(--success)', 'var(--warning)'];

/** Sales per day as bars, from overview.gmv_series. */
export function SalesPerDay({ series }) {
  const max = Math.max(1, ...series.map((p) => p.gmv_minor));
  if (series.every((p) => !p.gmv_minor)) return <p className="muted">No paid sales in this period yet.</p>;
  return (
    <>
      <svg className="chart" viewBox={`0 0 ${series.length * 10} 100`} preserveAspectRatio="none" role="img" aria-label="Sales per day">
        {[25, 50, 75].map((y) => <line key={y} className="grid" x1="0" x2={series.length * 10} y1={y} y2={y} strokeWidth="0.3" vectorEffect="non-scaling-stroke" />)}
        {series.map((p, i) => {
          const h = (p.gmv_minor / max) * 96;
          return (
            <rect key={p.date} className="bar" x={i * 10 + 1.5} y={100 - h} width="7" height={Math.max(h, 0.6)} rx="1.5">
              <title>{`${date(p.date)}: ${kobo(p.gmv_minor)}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="spread faint" style={{ marginTop: 6 }}>
        <span>{date(series[0].date)}</span>
        <span>Best day {koboShort(max)}</span>
        <span>{date(series[series.length - 1].date)}</span>
      </div>
    </>
  );
}

/** Share of sales per category, from overview.gmv_by_category. */
export function SalesByCategory({ byCategory }) {
  const cats = Object.entries(byCategory || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = cats.reduce((s, [, v]) => s + v, 0);
  if (!total) return <p className="muted">No sales yet.</p>;
  return (
    <>
      <div className="split-bar">
        {cats.map(([k, v], i) => <span key={k} style={{ width: `${(v / total) * 100}%`, background: COLORS[i % COLORS.length] }} />)}
      </div>
      <div className="legend">
        {cats.map(([k, v], i) => (
          <div key={k}>
            <i style={{ background: COLORS[i % COLORS.length] }} />
            {CATEGORY[k] || label(k)}
            <span className="faint">{Math.round((v / total) * 100)}%</span>
            <b>{kobo(v)}</b>
          </div>
        ))}
      </div>
    </>
  );
}
