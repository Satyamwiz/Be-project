import React, { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  G,
  Line,
  Path,
  Pattern,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { RADII } from '../constants/theme';
import { useRoomContext } from '../context/RoomContext';
import { RoomScan, formatArea, formatLength } from '../types/room';
import { computeRoomOpenings } from '../utils/layout';

interface RoomBlueprintProps {
  room: RoomScan;
  showGrid?: boolean;
  showDimensions?: boolean;
}

export const RoomBlueprint = forwardRef<React.ComponentRef<typeof View>, RoomBlueprintProps>(
  function RoomBlueprint({ room, showGrid = true, showDimensions = true }, ref) {
    const { theme, settings } = useRoomContext();
    const unit = settings.unit;

    const canvasW = 360;
    const canvasH = 320;
    const pad = 58;
    const availW = canvasW - pad * 2;
    const availH = canvasH - pad * 2;
    const scale = Math.min(availW / room.length, availH / room.width);
    const rectW = room.length * scale;
    const rectH = room.width * scale;
    const x0 = (canvasW - rectW) / 2;
    const y0 = (canvasH - rectH) / 2;
    const wallStroke = 6;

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
      <View
        ref={ref}
        collapsable={false}
        style={[
          styles.wrapper,
          {
            backgroundColor: theme.blueprintBg,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {room.name}
            </Text>
            <Text style={[styles.meta, { color: theme.textMuted }]}>
              2D Architectural Floor Plan · Scale 1:{Math.round(100 / Math.max(1, scale / 10))}
            </Text>
          </View>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: theme.accentPurple }]} />
              <Text style={[styles.legendLabel, { color: theme.textSecondary }]}>
                Door ({room.doors})
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: '#38BDF8' }]} />
              <Text style={[styles.legendLabel, { color: theme.textSecondary }]}>
                Win ({room.windows})
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.svgContainer}>
          <Svg width="100%" height={300} viewBox={`0 0 ${canvasW} ${canvasH}`}>
            <Defs>
              <Pattern
                id="cadGrid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <Path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke={theme.blueprintGrid}
                  strokeWidth="0.9"
                />
              </Pattern>
            </Defs>

            <Rect x="0" y="0" width={canvasW} height={canvasH} fill={theme.blueprintBg} />
            {showGrid ? (
              <Rect x="0" y="0" width={canvasW} height={canvasH} fill="url(#cadGrid)" />
            ) : null}

            {/* Outer CAD border */}
            <Rect
              x="8"
              y="8"
              width={canvasW - 16}
              height={canvasH - 16}
              fill="none"
              stroke={theme.border}
              strokeWidth="1"
            />

            {/* Room floor + structural walls */}
            <Rect
              x={x0}
              y={y0}
              width={rectW}
              height={rectH}
              fill="rgba(59, 130, 246, 0.08)"
              stroke={theme.blueprintLine}
              strokeWidth={wallStroke}
            />

            {/* Openings (Doors & Windows) */}
            {openings.map((op) => {
              const opPx = op.widthMeters * scale;
              const centerPx = op.centerMeters * scale;

              if (op.wall === 'north' || op.wall === 'south') {
                const y = op.wall === 'north' ? y0 : y0 + rectH;
                const xStart = x0 + centerPx - opPx / 2;
                const xEnd = x0 + centerPx + opPx / 2;

                if (op.kind === 'window') {
                  return (
                    <G key={op.id}>
                      <Line
                        x1={xStart}
                        y1={y}
                        x2={xEnd}
                        y2={y}
                        stroke={theme.blueprintBg}
                        strokeWidth={wallStroke + 2}
                      />
                      <Line
                        x1={xStart}
                        y1={y - 1.8}
                        x2={xEnd}
                        y2={y - 1.8}
                        stroke="#38BDF8"
                        strokeWidth="2"
                      />
                      <Line
                        x1={xStart}
                        y1={y + 1.8}
                        x2={xEnd}
                        y2={y + 1.8}
                        stroke="#38BDF8"
                        strokeWidth="2"
                      />
                    </G>
                  );
                }

                const dir = op.wall === 'north' ? 1 : -1;
                const arcEndY = y + dir * opPx;
                const sweepFlag = op.wall === 'north' ? 1 : 0;

                return (
                  <G key={op.id}>
                    <Line
                      x1={xStart}
                      y1={y}
                      x2={xEnd}
                      y2={y}
                      stroke={theme.blueprintBg}
                      strokeWidth={wallStroke + 3}
                    />
                    <Line
                      x1={xStart}
                      y1={y}
                      x2={xStart}
                      y2={arcEndY}
                      stroke={theme.accentPurple}
                      strokeWidth="2"
                    />
                    <Path
                      d={`M ${xStart} ${arcEndY} A ${opPx} ${opPx} 0 0 ${sweepFlag} ${xEnd} ${y}`}
                      fill="none"
                      stroke={theme.accentPurple}
                      strokeWidth="1.3"
                      strokeDasharray="3 3"
                    />
                  </G>
                );
              }

              const x = op.wall === 'west' ? x0 : x0 + rectW;
              const yStart = y0 + centerPx - opPx / 2;
              const yEnd = y0 + centerPx + opPx / 2;

              if (op.kind === 'window') {
                return (
                  <G key={op.id}>
                    <Line
                      x1={x}
                      y1={yStart}
                      x2={x}
                      y2={yEnd}
                      stroke={theme.blueprintBg}
                      strokeWidth={wallStroke + 2}
                    />
                    <Line
                      x1={x - 1.8}
                      y1={yStart}
                      x2={x - 1.8}
                      y2={yEnd}
                      stroke="#38BDF8"
                      strokeWidth="2"
                    />
                    <Line
                      x1={x + 1.8}
                      y1={yStart}
                      x2={x + 1.8}
                      y2={yEnd}
                      stroke="#38BDF8"
                      strokeWidth="2"
                    />
                  </G>
                );
              }

              const dir = op.wall === 'west' ? 1 : -1;
              const arcEndX = x + dir * opPx;
              const sweepFlag = op.wall === 'west' ? 0 : 1;

              return (
                <G key={op.id}>
                  <Line
                    x1={x}
                    y1={yStart}
                    x2={x}
                    y2={yEnd}
                    stroke={theme.blueprintBg}
                    strokeWidth={wallStroke + 3}
                  />
                  <Line
                    x1={x}
                    y1={yStart}
                    x2={arcEndX}
                    y2={yStart}
                    stroke={theme.accentPurple}
                    strokeWidth="2"
                  />
                  <Path
                    d={`M ${arcEndX} ${yStart} A ${opPx} ${opPx} 0 0 ${sweepFlag} ${x} ${yEnd}`}
                    fill="none"
                    stroke={theme.accentPurple}
                    strokeWidth="1.3"
                    strokeDasharray="3 3"
                  />
                </G>
              );
            })}

            {/* Dimension indicators */}
            {showDimensions ? (
              <G>
                {/* Top length indicator */}
                <Line
                  x1={x0}
                  y1={y0 - 20}
                  x2={x0 + rectW}
                  y2={y0 - 20}
                  stroke={theme.textSecondary}
                  strokeWidth="1.2"
                />
                <Line
                  x1={x0}
                  y1={y0 - 26}
                  x2={x0}
                  y2={y0 - 14}
                  stroke={theme.textSecondary}
                  strokeWidth="1.2"
                />
                <Line
                  x1={x0 + rectW}
                  y1={y0 - 26}
                  x2={x0 + rectW}
                  y2={y0 - 14}
                  stroke={theme.textSecondary}
                  strokeWidth="1.2"
                />
                <SvgText
                  x={x0 + rectW / 2}
                  y={y0 - 26}
                  fill={theme.textPrimary}
                  fontSize="11"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {lenLabel}
                </SvgText>

                {/* Bottom duplicate indicator */}
                <Line
                  x1={x0}
                  y1={y0 + rectH + 20}
                  x2={x0 + rectW}
                  y2={y0 + rectH + 20}
                  stroke={theme.textMuted}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />

                {/* Left width indicator */}
                <Line
                  x1={x0 - 20}
                  y1={y0}
                  x2={x0 - 20}
                  y2={y0 + rectH}
                  stroke={theme.textSecondary}
                  strokeWidth="1.2"
                />
                <Line
                  x1={x0 - 26}
                  y1={y0}
                  x2={x0 - 14}
                  y2={y0}
                  stroke={theme.textSecondary}
                  strokeWidth="1.2"
                />
                <Line
                  x1={x0 - 26}
                  y1={y0 + rectH}
                  x2={x0 - 14}
                  y2={y0 + rectH}
                  stroke={theme.textSecondary}
                  strokeWidth="1.2"
                />
                <SvgText
                  x={x0 - 28}
                  y={y0 + rectH / 2}
                  fill={theme.textPrimary}
                  fontSize="11"
                  fontWeight="600"
                  textAnchor="middle"
                  transform={`rotate(-90 ${x0 - 28} ${y0 + rectH / 2})`}
                >
                  {widLabel}
                </SvgText>

                {/* Scale Bar */}
                <Line
                  x1={22}
                  y1={canvasH - 20}
                  x2={22 + Math.min(80, scale)}
                  y2={canvasH - 20}
                  stroke={theme.accentBlue}
                  strokeWidth="2"
                />
                <SvgText
                  x={22}
                  y={canvasH - 25}
                  fill={theme.textMuted}
                  fontSize="9"
                >
                  1.0 m ref
                </SvgText>
              </G>
            ) : null}

            {/* Room Center Area Callout */}
            <SvgText
              x={canvasW / 2}
              y={canvasH / 2 - 4}
              fill={theme.textPrimary}
              fontSize="16"
              fontWeight="700"
              textAnchor="middle"
            >
              {areaLabel}
            </SvgText>
            <SvgText
              x={canvasW / 2}
              y={canvasH / 2 + 13}
              fill={theme.blueprintLine}
              fontSize="10"
              textAnchor="middle"
            >
              {`H: ${hgtLabel}`}
            </SvgText>
          </Svg>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    fontSize: 11,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  svgContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: RADII.md,
  },
});
