import { useState } from "react";
import { CHART_PALETTE, formatMoney, splitMoneyParts } from "../utils/constants.js";

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutArc(cx, cy, outerR, innerR, startAngle, endAngle) {
  const sweep = endAngle - startAngle;
  if (sweep <= 0.1) return "";
  const safeEnd = sweep >= 359.8 ? startAngle + 359.8 : endAngle;
  const largeArc = safeEnd - startAngle > 180 ? 1 : 0;

  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, safeEnd);
  const p3 = polarToCartesian(cx, cy, innerR, safeEnd);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function DonutChart({
  items = [],
  total = 0,
  centerLabel = "Total Expenses",
  currency = "INR",
  selectedCategory = null,
  onSelectCategory,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const size = 260;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 112;
  const innerR = 72;

  const activeItems = items.filter((i) => Number(i.total) > 0);
  const sum = total > 0 ? total : activeItems.reduce((acc, i) => acc + Number(i.total || 0), 0);

  let cursor = 0;
  const gapDeg = activeItems.length > 1 ? 4.5 : 0;

  const slices = activeItems.map((item, idx) => {
    const val = Number(item.total || 0);
    const pct = sum > 0 ? (val / sum) * 100 : 0;
    const rawSweep = (pct / 100) * 360;
    const startAngle = cursor + gapDeg / 2;
    const endAngle = Math.max(startAngle + 1.5, cursor + rawSweep - gapDeg / 2);
    const midAngle = (startAngle + endAngle) / 2;
    cursor += rawSweep;
    return {
      ...item,
      idx,
      value: val,
      pct,
      pctRounded: Math.round(pct),
      color: item.color || CHART_PALETTE[idx % CHART_PALETTE.length],
      startAngle,
      endAngle,
      midAngle,
    };
  });

  const activeIdx =
    hoveredIdx !== null
      ? hoveredIdx
      : selectedCategory
      ? slices.findIndex((s) => s.category === selectedCategory)
      : slices.length > 0
      ? 0
      : -1;

  const activeSlice = activeIdx >= 0 ? slices[activeIdx] : null;
  const displayAmount = activeSlice && hoveredIdx !== null ? activeSlice.value : sum;
  const displayLabel =
    activeSlice && hoveredIdx !== null ? activeSlice.category : centerLabel;
  const moneyParts = splitMoneyParts(displayAmount, currency);

  const tooltipPos = activeSlice
    ? polarToCartesian(cx, cy, outerR - 6, activeSlice.midAngle)
    : null;

  return (
    <div className="donut-wrap">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="donut-svg"
        role="img"
        aria-label={`${centerLabel}: ${formatMoney(sum, currency)}`}
      >
        <defs>
          <pattern
            id="donut-hatch"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <rect width="7" height="7" fill="#F1F2F7" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="#D8DCE8" strokeWidth="2.4" />
          </pattern>
        </defs>

        {slices.length === 0 ? (
          <path
            d={describeDonutArc(cx, cy, outerR, innerR, 0, 359.8)}
            fill="url(#donut-hatch)"
          />
        ) : (
          slices.map((slice) => {
            const isHighlighted = activeSlice?.idx === slice.idx;
            const expandedOuter = isHighlighted ? outerR + 5 : outerR;
            const path = describeDonutArc(
              cx,
              cy,
              expandedOuter,
              innerR,
              slice.startAngle,
              slice.endAngle
            );
            return (
              <path
                key={slice.category}
                d={path}
                fill={slice.color}
                className={`donut-slice ${isHighlighted ? "active" : ""}`}
                tabIndex={0}
                role="button"
                aria-label={`${slice.category}: ${formatMoney(slice.value, currency)} (${slice.pctRounded}%)`}
                onMouseEnter={() => setHoveredIdx(slice.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(slice.idx)}
                onBlur={() => setHoveredIdx(null)}
                onClick={() =>
                  onSelectCategory &&
                  onSelectCategory(
                    selectedCategory === slice.category ? null : slice.category
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectCategory &&
                      onSelectCategory(
                        selectedCategory === slice.category ? null : slice.category
                      );
                  }
                }}
              />
            );
          })
        )}

        {activeSlice && tooltipPos && (
          <g
            className="donut-tooltip-badge"
            transform={`translate(${Math.max(30, Math.min(size - 30, tooltipPos.x)).toFixed(
              1
            )}, ${Math.max(20, Math.min(size - 20, tooltipPos.y)).toFixed(1)})`}
            pointerEvents="none"
          >
            <rect x="-24" y="-14" width="48" height="26" rx="13" fill="#111827" />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="700"
            >
              {activeSlice.pctRounded}%
            </text>
          </g>
        )}
      </svg>

      <div className="donut-center" aria-live="polite">
        <span className="donut-center-label">{displayLabel}</span>
        <div className="donut-center-value tabular-nums">
          <span>{moneyParts.main}</span>
          <span className="money-fraction">{moneyParts.fraction}</span>
        </div>
      </div>
    </div>
  );
}

export function BarChart({ items = [], total = 0, currency = "INR", selectedCategory, onSelectCategory }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const activeItems = items.filter((i) => Number(i.total) > 0).slice(0, 7);
  const maxVal = Math.max(...activeItems.map((i) => Number(i.total || 0)), 1);

  if (activeItems.length === 0) {
    return (
      <div className="bar-chart-empty">
        No transactions recorded for this period yet.
      </div>
    );
  }

  const width = 420;
  const height = 220;
  const padTop = 30;
  const padBottom = 38;
  const padX = 16;
  const chartH = height - padTop - padBottom;
  const slotW = (width - padX * 2) / activeItems.length;
  const barW = Math.min(42, Math.max(18, slotW * 0.56));

  return (
    <div className="bar-chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="bar-chart-svg"
        role="img"
        aria-label="Category breakdown bar chart"
      >
        {[0, 0.33, 0.66, 1].map((step) => {
          const y = padTop + chartH * (1 - step);
          return (
            <line
              key={step}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#ECEEF5"
              strokeDasharray={step === 0 ? "0" : "4 4"}
              strokeWidth="1"
            />
          );
        })}

        {activeItems.map((item, idx) => {
          const val = Number(item.total || 0);
          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
          const barH = Math.max(8, (val / maxVal) * chartH);
          const x = padX + idx * slotW + (slotW - barW) / 2;
          const y = padTop + chartH - barH;
          const color = item.color || CHART_PALETTE[idx % CHART_PALETTE.length];
          const isFocused = hoveredIdx === idx || selectedCategory === item.category;
          const shortLabel =
            item.category.length > 8 ? `${item.category.slice(0, 7)}…` : item.category;

          return (
            <g
              key={item.category}
              className="bar-col"
              tabIndex={0}
              role="button"
              aria-label={`${item.category}: ${formatMoney(val, currency)} (${pct}%)`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              onClick={() =>
                onSelectCategory &&
                onSelectCategory(selectedCategory === item.category ? null : item.category)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectCategory &&
                    onSelectCategory(selectedCategory === item.category ? null : item.category);
                }
              }}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={Math.min(10, barW / 2)}
                fill={color}
                opacity={hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1}
              />
              <text
                x={x + barW / 2}
                y={y - 8}
                textAnchor="middle"
                fill={isFocused ? "#111827" : "#64748B"}
                fontSize="11"
                fontWeight="700"
              >
                {pct}%
              </text>
              <text
                x={x + barW / 2}
                y={height - 14}
                textAnchor="middle"
                fill={isFocused ? "#111827" : "#64748B"}
                fontSize="11"
                fontWeight={isFocused ? "700" : "500"}
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function CircularProgressRing({
  percentage = 0,
  color = "#7E57FF",
  size = 54,
  strokeWidth = 5,
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;
  const isOver = percentage > 100;
  const ringColor = isOver ? "#EF4444" : color;

  return (
    <div
      className="progress-ring"
      style={{ width: size, height: size }}
      aria-label={`${Math.round(percentage)}% used`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`${ringColor}24`}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 0.35s ease" }}
        />
      </svg>
      <span className="progress-ring-label tabular-nums" style={{ color: ringColor }}>
        {Math.round(percentage)}%
      </span>
    </div>
  );
}
