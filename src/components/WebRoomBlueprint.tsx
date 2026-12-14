import React from 'react';
import { MeasurementUnit, RoomScan, ThemePalette, formatArea, formatLength } from '../types/room';
import { computeRoomOpenings } from '../utils/layout';

interface WebRoomBlueprintProps {
  room: RoomScan;
  theme: ThemePalette;
  unit: MeasurementUnit;
  showGrid: boolean;
  showDimensions: boolean;
}

export function WebRoomBlueprint({
  room,
  theme,
  unit,
  showGrid,
  showDimensions,
}: WebRoomBlueprintProps) {
  const canvasW = 680;
  const canvasH = 480;
  const pad = 92;
  const availW = canvasW - pad * 2;
  const availH = canvasH - pad * 2;
  const scale = Math.min(availW / room.length, availH / room.width);
  const rectW = room.length * scale;
  const rectH = room.width * scale;
  const x0 = (canvasW - rectW) / 2;
  const y0 = (canvasH - rectH) / 2;
  const wallStroke = 8;

  const openings = computeRoomOpenings(
    room.length,
    room.width,
    room.height,
    room.doors,
    room.windows
  );

  const lenLabel = formatLength(room.length, unit);
  const widLabel = formatLength(room.width, unit);
  const areaLabel = formatArea(room.area, unit);
  const hgtLabel = formatLength(room.height, unit);

  return (
    <div
      className="rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: theme.blueprintBg,
        borderColor: theme.border,
      }}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold" style={{ color: theme.textPrimary }}>
            {room.name}
          </h3>
          <p className="text-xs font-mono-num" style={{ color: theme.textMuted }}>
            2D Architectural Floor Plan · Scale 1:{Math.round(100 / Math.max(1, scale / 16))}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs" style={{ color: theme.textSecondary }}>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: theme.accentPurple }}
            />
            Doors ({room.doors})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: '#38BDF8' }}
            />
            Windows ({room.windows})
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border" style={{ borderColor: theme.border }}>
        <svg
          viewBox={`0 0 ${canvasW} ${canvasH}`}
          className="h-auto w-full block"
          role="img"
          aria-label={`2D architectural floor plan for ${room.name}`}
        >
          <defs>
            <pattern id="webCadGrid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke={theme.blueprintGrid}
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect x="0" y="0" width={canvasW} height={canvasH} fill={theme.blueprintBg} />
          {showGrid && (
            <rect x="0" y="0" width={canvasW} height={canvasH} fill="url(#webCadGrid)" />
          )}

          <rect
            x="14"
            y="14"
            width={canvasW - 28}
            height={canvasH - 28}
            fill="none"
            stroke={theme.border}
            strokeWidth="1"
          />

          <rect
            x={x0}
            y={y0}
            width={rectW}
            height={rectH}
            fill="rgba(59, 130, 246, 0.08)"
            stroke={theme.blueprintLine}
            strokeWidth={wallStroke}
          />

          {openings.map((op) => {
            const opPx = op.widthMeters * scale;
            const centerPx = op.centerMeters * scale;

            if (op.wall === 'north' || op.wall === 'south') {
              const y = op.wall === 'north' ? y0 : y0 + rectH;
              const xStart = x0 + centerPx - opPx / 2;
              const xEnd = x0 + centerPx + opPx / 2;

              if (op.kind === 'window') {
                return (
                  <g key={op.id}>
                    <line
                      x1={xStart}
                      y1={y}
                      x2={xEnd}
                      y2={y}
                      stroke={theme.blueprintBg}
                      strokeWidth={wallStroke + 2}
                    />
                    <line x1={xStart} y1={y - 2} x2={xEnd} y2={y - 2} stroke="#38BDF8" strokeWidth="2.5" />
                    <line x1={xStart} y1={y + 2} x2={xEnd} y2={y + 2} stroke="#38BDF8" strokeWidth="2.5" />
                  </g>
                );
              }

              const dir = op.wall === 'north' ? 1 : -1;
              const arcEndY = y + dir * opPx;
              const sweepFlag = op.wall === 'north' ? 1 : 0;

              return (
                <g key={op.id}>
                  <line
                    x1={xStart}
                    y1={y}
                    x2={xEnd}
                    y2={y}
                    stroke={theme.blueprintBg}
                    strokeWidth={wallStroke + 3}
                  />
                  <line
                    x1={xStart}
                    y1={y}
                    x2={xStart}
                    y2={arcEndY}
                    stroke={theme.accentPurple}
                    strokeWidth="2.2"
                  />
                  <path
                    d={`M ${xStart} ${arcEndY} A ${opPx} ${opPx} 0 0 ${sweepFlag} ${xEnd} ${y}`}
                    fill="none"
                    stroke={theme.accentPurple}
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                </g>
              );
            }

            const x = op.wall === 'west' ? x0 : x0 + rectW;
            const yStart = y0 + centerPx - opPx / 2;
            const yEnd = y0 + centerPx + opPx / 2;

            if (op.kind === 'window') {
              return (
                <g key={op.id}>
                  <line
                    x1={x}
                    y1={yStart}
                    x2={x}
                    y2={yEnd}
                    stroke={theme.blueprintBg}
                    strokeWidth={wallStroke + 2}
                  />
                  <line x1={x - 2} y1={yStart} x2={x - 2} y2={yEnd} stroke="#38BDF8" strokeWidth="2.5" />
                  <line x1={x + 2} y1={yStart} x2={x + 2} y2={yEnd} stroke="#38BDF8" strokeWidth="2.5" />
                </g>
              );
            }

            const dir = op.wall === 'west' ? 1 : -1;
            const arcEndX = x + dir * opPx;
            const sweepFlag = op.wall === 'west' ? 0 : 1;

            return (
              <g key={op.id}>
                <line
                  x1={x}
                  y1={yStart}
                  x2={x}
                  y2={yEnd}
                  stroke={theme.blueprintBg}
                  strokeWidth={wallStroke + 3}
                />
                <line
                  x1={x}
                  y1={yStart}
                  x2={arcEndX}
                  y2={yStart}
                  stroke={theme.accentPurple}
                  strokeWidth="2.2"
                />
                <path
                  d={`M ${arcEndX} ${yStart} A ${opPx} ${opPx} 0 0 ${sweepFlag} ${x} ${yEnd}`}
                  fill="none"
                  stroke={theme.accentPurple}
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
              </g>
            );
          })}

          {showDimensions && (
            <g>
              <line x1={x0} y1={y0 - 28} x2={x0 + rectW} y2={y0 - 28} stroke={theme.textSecondary} strokeWidth="1.4" />
              <line x1={x0} y1={y0 - 36} x2={x0} y2={y0 - 20} stroke={theme.textSecondary} strokeWidth="1.4" />
              <line x1={x0 + rectW} y1={y0 - 36} x2={x0 + rectW} y2={y0 - 20} stroke={theme.textSecondary} strokeWidth="1.4" />
              <text
                x={x0 + rectW / 2}
                y={y0 - 36}
                fill={theme.textPrimary}
                fontSize="13"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
                textAnchor="middle"
              >
                {lenLabel}
              </text>

              <line
                x1={x0}
                y1={y0 + rectH + 26}
                x2={x0 + rectW}
                y2={y0 + rectH + 26}
                stroke={theme.textMuted}
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              <line x1={x0 - 28} y1={y0} x2={x0 - 28} y2={y0 + rectH} stroke={theme.textSecondary} strokeWidth="1.4" />
              <line x1={x0 - 36} y1={y0} x2={x0 - 20} y2={y0} stroke={theme.textSecondary} strokeWidth="1.4" />
              <line x1={x0 - 36} y1={y0 + rectH} x2={x0 - 20} y2={y0 + rectH} stroke={theme.textSecondary} strokeWidth="1.4" />
              <text
                x={x0 - 38}
                y={y0 + rectH / 2}
                fill={theme.textPrimary}
                fontSize="13"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
                textAnchor="middle"
                transform={`rotate(-90 ${x0 - 38} ${y0 + rectH / 2})`}
              >
                {widLabel}
              </text>

              <line x1={32} y1={canvasH - 30} x2={32 + Math.min(110, scale)} y2={canvasH - 30} stroke={theme.accentBlue} strokeWidth="2.5" />
              <text x={32} y={canvasH - 38} fill={theme.textMuted} fontSize="11" fontFamily="JetBrains Mono, monospace">
                1.0 m scale ref
              </text>
            </g>
          )}

          <text
            x={canvasW / 2}
            y={canvasH / 2 - 4}
            fill={theme.textPrimary}
            fontSize="22"
            fontWeight="700"
            textAnchor="middle"
          >
            {areaLabel}
          </text>
          <text
            x={canvasW / 2}
            y={canvasH / 2 + 16}
            fill={theme.blueprintLine}
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            CEILING {hgtLabel}
          </text>
        </svg>
      </div>
    </div>
  );
}
