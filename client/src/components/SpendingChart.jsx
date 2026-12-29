import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatInr } from '../utils/format.js';

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-control border border-line bg-surface px-3.5 py-2.5 text-xs shadow-elevated">
      <p className="font-medium text-navy-900">{item.label}</p>
      <p className="mt-0.5 text-sm font-semibold text-navy-900 tabular-nums">
        {formatInr(item.total)}
      </p>
      {item.detail && <p className="mt-0.5 text-[11px] text-ink-muted">{item.detail}</p>}
    </div>
  );
}

export function SpendingChart({ optimization, selectedScenarioId }) {
  const { scenarioA, candidateScenarios, recommendation } = optimization;
  const activeScenarioB =
    candidateScenarios.find((s) => s.id === selectedScenarioId) || optimization.scenarioB;

  if (!activeScenarioB) {
    return null;
  }

  const data = [
    {
      label: 'Checkout now',
      total: scenarioA.currentPayable,
      color: recommendation.action === 'checkout_now' ? '#0D1B2A' : '#B8BEC7',
      detail: 'Current cart total',
    },
    {
      label: 'Add items',
      total: activeScenarioB.newPayable,
      color: recommendation.action === 'add_items' ? '#0F6B64' : '#D4D1C8',
      detail: `+${formatInr(activeScenarioB.additionalItemsRequired)} items, −${formatInr(activeScenarioB.feesWaived)} fees`,
    },
  ];

  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-navy-900">
          Total spending comparison
        </h3>
        <span className="text-[11px] text-ink-muted">Lower bar costs less</span>
      </div>
      <div className="mt-5 h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 12, left: 0, bottom: 2 }} barSize={64}>
            <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="#EEEDE8" />
            <XAxis
              dataKey="label"
              tick={{ fill: '#4A5563', fontSize: 12, fontWeight: 500 }}
              axisLine={{ stroke: '#E6E4DE' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#6E7885', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `₹${v}`}
              width={56}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(13, 27, 42, 0.03)' }} />
            <Bar dataKey="total" radius={[6, 6, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.label} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
