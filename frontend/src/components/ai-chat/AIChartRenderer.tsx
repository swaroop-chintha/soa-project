import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { ChartData } from '../../types/aiChat';
import { BarChart3, TrendingUp } from 'lucide-react';

interface AIChartRendererProps {
  chart: ChartData;
}

const PALETTE = ['#5B4886', '#8B7CE8', '#10B981', '#F59E0B', '#EF4444'];

export const AIChartRenderer: React.FC<AIChartRendererProps> = ({ chart }) => {
  const { chart_type, title, data, x_key, y_keys, description } = chart;

  if (!data || data.length === 0) {
    return null;
  }

  const formatValue = (val: any) => {
    if (typeof val === 'number') {
      if (val >= 1000) return val.toLocaleString('en-IN');
      return val;
    }
    return val;
  };

  return (
    <div className="my-3 p-3 bg-white rounded-xl border border-[#E5E1F0] shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {chart_type === 'line' ? (
            <TrendingUp size={16} className="text-[#5B4886]" />
          ) : (
            <BarChart3 size={16} className="text-[#5B4886]" />
          )}
          <h4 className="text-xs font-bold text-[#211D2B]">{title}</h4>
        </div>
        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#F0EDFF] text-[#5B4886]">
          Live Analytics
        </span>
      </div>

      {description && (
        <p className="text-[11px] text-[#6B6280] mb-3">{description}</p>
      )}

      <div className="w-full h-44 text-[10px]">
        <ResponsiveContainer width="100%" height="100%">
          {chart_type === 'line' ? (
            <LineChart data={data} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1EDF8" />
              <XAxis dataKey={x_key} stroke="#8C849E" tick={{ fontSize: 10 }} />
              <YAxis stroke="#8C849E" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E5E1F0',
                  borderRadius: 8,
                  fontSize: 11,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                }}
                formatter={formatValue}
              />
              <Legend wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
              {y_keys.map((k, idx) => (
                <Line
                  key={k}
                  type="monotone"
                  dataKey={k}
                  stroke={PALETTE[idx % PALETTE.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1EDF8" />
              <XAxis dataKey={x_key} stroke="#8C849E" tick={{ fontSize: 10 }} />
              <YAxis stroke="#8C849E" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E5E1F0',
                  borderRadius: 8,
                  fontSize: 11,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                }}
                formatter={formatValue}
              />
              <Legend wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
              {y_keys.map((k, idx) => (
                <Bar
                  key={k}
                  dataKey={k}
                  fill={PALETTE[idx % PALETTE.length]}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
