import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { useLanguage } from '../../../context/LanguageContext';
import { DashboardCard } from '../../components/common/DashboardCard';
import {
  formatRupees,
  withAlpha,
  type MobileThemeTokens,
} from '../../theme/mobileTheme';

export type ChartTimeframe = 'today' | 'week' | 'month' | 'year';

interface Props {
  tokens: MobileThemeTokens;
  bills: any[];
}

interface ChartPoint {
  label: string;
  amountPaise: number;
}

const buildSmoothLinePath = (pts: { x: number; y: number }[]): string => {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
};

export const SalesChartCard: React.FC<Props> = ({ tokens, bills }) => {
  const { t } = useLanguage();
  const [timeframe, setTimeframe] = useState<ChartTimeframe>('week');
  const [chartWidth, setChartWidth] = useState(300);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    setSelectedIdx(null);
  }, [timeframe]);

  const chartData = useMemo<ChartPoint[]>(() => {
    const now = new Date();

    if (timeframe === 'today') {
      const todayKey = now.toISOString().slice(0, 10);
      const slots = [
        { label: '9a', start: 0, end: 11 },
        { label: '12p', start: 12, end: 14 },
        { label: '3p', start: 15, end: 17 },
        { label: '6p', start: 18, end: 20 },
        { label: '9p', start: 21, end: 23 },
      ];
      return slots.map((s) => {
        let sum = 0;
        for (const b of bills) {
          const dt = new Date(b.purchasedAtMs || b.createdAt || Date.now());
          if (dt.toISOString().slice(0, 10) === todayKey) {
            const hr = dt.getHours();
            if (hr >= s.start && hr <= s.end) {
              sum += Number(b.totalPaise || 0);
            }
          }
        }
        return { label: s.label, amountPaise: sum };
      });
    }

    if (timeframe === 'week') {
      const days: ChartPoint[] = [];
      for (let i = 6; i >= 0; i--) {
        const target = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayKey = target.toISOString().slice(0, 10);
        const label = target.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3);
        let sum = 0;
        for (const b of bills) {
          const d = new Date(b.purchasedAtMs || b.createdAt || Date.now())
            .toISOString()
            .slice(0, 10);
          if (d === dayKey) sum += Number(b.totalPaise || 0);
        }
        days.push({ label, amountPaise: sum });
      }
      return days;
    }

    if (timeframe === 'month') {
      const weeks: ChartPoint[] = [];
      for (let w = 3; w >= 0; w--) {
        const weekStart = now.getTime() - (w + 1) * 7 * 24 * 60 * 60 * 1000;
        const weekEnd = now.getTime() - w * 7 * 24 * 60 * 60 * 1000;
        let sum = 0;
        for (const b of bills) {
          const ms = Number(b.purchasedAtMs || b.createdAt || 0);
          if (ms >= weekStart && ms < weekEnd) {
            sum += Number(b.totalPaise || 0);
          }
        }
        weeks.push({ label: `W${4 - w}`, amountPaise: sum });
      }
      return weeks;
    }

    const months: ChartPoint[] = [];
    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' }).slice(0, 3);
      let sum = 0;
      for (const b of bills) {
        const dateStr = new Date(b.purchasedAtMs || b.createdAt || Date.now())
          .toISOString()
          .slice(0, 7);
        if (dateStr === mKey) sum += Number(b.totalPaise || 0);
      }
      months.push({ label, amountPaise: sum });
    }
    return months;
  }, [bills, timeframe]);

  const maxAmount = useMemo(() => {
    const highest = Math.max(...chartData.map((d) => d.amountPaise), 0);
    return highest > 0 ? highest : 100000;
  }, [chartData]);

  const totalPeriodSales = useMemo(
    () => chartData.reduce((acc, d) => acc + d.amountPaise, 0),
    [chartData]
  );

  const activeIndex =
    selectedIdx !== null && selectedIdx < chartData.length
      ? selectedIdx
      : chartData.length - 1;
  const activePoint = chartData[activeIndex];

  const svgHeight = 126;
  const padX = 16;
  const topY = 14;
  const bottomY = 104;

  const coords = useMemo(() => {
    const usableW = Math.max(40, chartWidth - padX * 2);
    const count = chartData.length;
    return chartData.map((pt, idx) => {
      const x =
        count <= 1
          ? chartWidth / 2
          : padX + (idx / (count - 1)) * usableW;
      const ratio = Math.max(0, Math.min(1, pt.amountPaise / maxAmount));
      const y = bottomY - ratio * (bottomY - topY);
      return { x, y, ...pt };
    });
  }, [chartData, chartWidth, maxAmount]);

  const linePath = useMemo(() => buildSmoothLinePath(coords), [coords]);

  const areaPath = useMemo(() => {
    if (coords.length === 0) return '';
    if (coords.length === 1) {
      return `${linePath} L ${coords[0].x.toFixed(1)} ${bottomY} L ${coords[0].x.toFixed(1)} ${bottomY} Z`;
    }
    const last = coords[coords.length - 1];
    const first = coords[0];
    return `${linePath} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`;
  }, [coords, linePath]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0 && w !== chartWidth) {
      setChartWidth(w);
    }
  };

  return (
    <DashboardCard tokens={tokens} style={styles.card}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            {t('Sales Overview', 'बिक्री रुझान')}
          </Text>
          <View style={styles.metricRow}>
            <Text style={[styles.subAmt, { color: tokens.accent }]}>
              {activePoint ? formatRupees(activePoint.amountPaise, true) : '₹0'}
            </Text>
            <Text style={[styles.subLabel, { color: tokens.textMuted }]}>
              {activePoint
                ? `• ${activePoint.label}`
                : `• ${formatRupees(totalPeriodSales, true)}`}
            </Text>
          </View>
        </View>

        <View style={[styles.segmented, { backgroundColor: tokens.subtleBg }]}>
          {(['today', 'week', 'month', 'year'] as ChartTimeframe[]).map((tf) => {
            const active = timeframe === tf;
            return (
              <TouchableOpacity
                key={tf}
                activeOpacity={0.8}
                onPress={() => setTimeframe(tf)}
                style={[
                  styles.segBtn,
                  active && { backgroundColor: tokens.accent },
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: active ? '#FFFFFF' : tokens.textSecondary },
                  ]}
                >
                  {tf === 'today'
                    ? '1D'
                    : tf === 'week'
                      ? '1W'
                      : tf === 'month'
                        ? '1M'
                        : '6M'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View onLayout={handleLayout} style={styles.chartWrap}>
        <Svg width={chartWidth} height={svgHeight}>
          <Defs>
            <LinearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={tokens.accent} stopOpacity="0.24" />
              <Stop offset="100%" stopColor={tokens.accent} stopOpacity="0.01" />
            </LinearGradient>
          </Defs>

          {[0.25, 0.5, 0.82].map((ratio, i) => {
            const gy = topY + (bottomY - topY) * ratio;
            return (
              <Line
                key={i}
                x1={padX}
                y1={gy}
                x2={chartWidth - padX}
                y2={gy}
                stroke={tokens.cardBorder}
                strokeDasharray="3 4"
                strokeWidth={1}
              />
            );
          })}

          {areaPath ? <Path d={areaPath} fill="url(#salesAreaGrad)" /> : null}
          {linePath ? (
            <Path
              d={linePath}
              fill="none"
              stroke={tokens.accent}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {coords.map((pt, idx) => {
            const isSel = idx === activeIndex;
            return (
              <Circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r={isSel ? 5 : 3}
                fill={isSel ? tokens.accent : tokens.cardBg}
                stroke={tokens.accent}
                strokeWidth={2}
              />
            );
          })}
        </Svg>

        <View style={[styles.labelsRow, { paddingHorizontal: padX - 4 }]}>
          {coords.map((pt, idx) => {
            const isSel = idx === activeIndex;
            return (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.75}
                onPress={() => setSelectedIdx(idx)}
                style={styles.labelHit}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.barLabel,
                    {
                      color: isSel ? tokens.accent : tokens.textMuted,
                      fontWeight: isSel ? '700' : '600',
                    },
                  ]}
                >
                  {pt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </DashboardCard>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subAmt: {
    fontSize: 14,
    fontWeight: '800',
  },
  subLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  segmented: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    gap: 2,
  },
  segBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
  },
  segText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chartWrap: {
    width: '100%',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  labelHit: {
    minWidth: 28,
    alignItems: 'center',
    paddingVertical: 3,
  },
  barLabel: {
    fontSize: 10.5,
  },
});