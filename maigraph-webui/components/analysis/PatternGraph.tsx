import { useState } from "react";

interface SkillGraphData {
  str: number; // proportion of time spent manipulating slides
  btn: number; // proportion of tap/hold notes, weighted higher for density and speed
  tec: number; // proportion of technical patterns (trills, jacks, umiyuri, spins)
  brk: number; // total breaks in the chart
  dns: number; // peak density of the chart (measured in notes per second)
}

interface SkillRadarGraphProps {
  data?: SkillGraphData;
  size?: number;
  colors?: {
    fill: string;
    stroke: string;
    grid: string;
    labels: string;
  };
}

export default function PatternGraph({ 
  data = { str: 45, btn: 75, tec: 60, brk: 35, dns: 80 },
  size = 280,
  colors = {
    fill: 'rgba(59, 130, 246, 0.3)',
    stroke: 'rgb(59, 130, 246)',
    grid: 'black',
    labels: 'black',
  }
}: SkillRadarGraphProps) {
  const axes = [
    { key: 'str', label: 'STR', angle: 0 },
    { key: 'btn', label: 'BTN', angle: 72 },
    { key: 'tec', label: 'TEC', angle: 144 },
    { key: 'brk', label: 'BRK', angle: 216 },
    { key: 'dns', label: 'DNS', angle: 288 },
  ];

  const [hoveredAxis, setHoveredAxis] = useState<string | null>(null);

  const center = size / 2;
  const maxRadius = (size / 2) - 60;
  const levels = 5;

  const polarToCartesian = (angle: number, radius: number) => {
    const angleRad = ((angle - 90) * Math.PI) / 180;
    return {
      x: center + radius * Math.cos(angleRad),
      y: center + radius * Math.sin(angleRad),
    };
  };

  const gridLevels = Array.from({ length: levels }, (_, i) => {
    const radius = (maxRadius / levels) * (i + 1);
    const points = axes.map(axis => polarToCartesian(axis.angle, radius));
    return points.map(p => `${p.x},${p.y}`).join(' ');
  });

  const dataPoints = axes.map(axis => {
    const value = data[axis.key as keyof SkillGraphData];
    const radius = (value / 100) * maxRadius;
    return polarToCartesian(axis.angle, radius);
  });
  const dataPolygon = dataPoints.map(p => `${p.x},${p.y}`).join(' ');

  const axisLines = axes.map(axis => {
    const end = polarToCartesian(axis.angle, maxRadius);
    return { start: { x: center, y: center }, end };
  });

  const labels = axes.map(axis => {
    const labelRadius = maxRadius + 30;
    const pos = polarToCartesian(axis.angle, labelRadius);
    const value = data[axis.key as keyof SkillGraphData];
    return { ...pos, label: axis.label, value, key: axis.key };
  });

  return (
    <svg width={size} height={size} className="drop-shadow-lg">
      {/* Grid circles */}
      {gridLevels.map((points, i) => (
        <polygon
          key={`grid-${i}`}
          points={points}
          fill="none"
          stroke={colors.grid}
          strokeWidth="1"
          opacity={0.3}
        />
      ))}

      {/* Axis lines */}
      {axisLines.map((line, i) => (
        <line
          key={`axis-${i}`}
          x1={line.start.x}
          y1={line.start.y}
          x2={line.end.x}
          y2={line.end.y}
          stroke={colors.grid}
          strokeWidth="1"
        />
      ))}

      {/* Data polygon */}
      <polygon
        points={dataPolygon}
        strokeWidth="3"
        strokeLinejoin="round"
        className="fill-indigo-500/30 stroke-indigo-500"
      />

      {/* Data points */}
      {dataPoints.map((point, i) => (
        <circle
          key={`point-${i}`}
          cx={point.x}
          cy={point.y}
          r="6"
          onMouseEnter={() => setHoveredAxis(axes[i].key)}
          onMouseLeave={() => setHoveredAxis(null)}
          style={{ cursor: 'pointer', transition: 'all 0.2s' }}
          className="fill-indigo-500"
          opacity={hoveredAxis === axes[i].key ? 1 : 0.8}
        />
      ))}

      {/* Labels */}
      {labels.map((label, i) => (
        <g
          key={`label-${i}`}
          onMouseEnter={() => setHoveredAxis(label.key)}
          onMouseLeave={() => setHoveredAxis(null)}
          style={{ cursor: 'pointer' }}
        >
          <text
            x={label.x}
            y={label.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="font-bold text-sm fill-black"
            style={{ 
              fontSize: hoveredAxis === label.key ? '16px' : '14px',
              transition: 'all 0.2s'
            }}
          >
            {label.label}
          </text>
          <text
            x={label.x}
            y={label.y + 16}
            textAnchor="middle"
            dominantBaseline="middle"
            className="text-xs fill-black"
            opacity={0.7}
          >
            {label.value.toFixed(0)}
          </text>
        </g>
      ))}
    </svg>
  );
}