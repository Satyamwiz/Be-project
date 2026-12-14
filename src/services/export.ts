import { MeasurementUnit, RoomScan, formatArea, formatLength } from '../types/room';
import { computeRoomOpenings } from '../utils/layout';

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'room_scan'
  );
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildBlueprintSvgString(room: RoomScan, unit: MeasurementUnit): string {
  const svgW = 800;
  const svgH = 620;
  const pad = 110;
  const availW = svgW - pad * 2;
  const availH = svgH - pad * 2;
  const scale = Math.min(availW / room.length, availH / room.width);
  const rectW = room.length * scale;
  const rectH = room.width * scale;
  const x0 = (svgW - rectW) / 2;
  const y0 = (svgH - rectH) / 2;
  const wallStroke = 8;

  const openings = computeRoomOpenings(
    room.length,
    room.width,
    room.height,
    room.doors,
    room.windows
  );

  const gridLines: string[] = [];
  for (let gx = 40; gx < svgW; gx += 40) {
    gridLines.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="${svgH}" stroke="#1D2536" stroke-width="1" />`);
  }
  for (let gy = 40; gy < svgH; gy += 40) {
    gridLines.push(`<line x1="0" y1="${gy}" x2="${svgW}" y2="${gy}" stroke="#1D2536" stroke-width="1" />`);
  }

  const openingSvg = openings
    .map((op) => {
      const opPx = op.widthMeters * scale;
      const centerPx = op.centerMeters * scale;
      if (op.wall === 'north' || op.wall === 'south') {
        const y = op.wall === 'north' ? y0 : y0 + rectH;
        const xStart = x0 + centerPx - opPx / 2;
        const xEnd = x0 + centerPx + opPx / 2;
        if (op.kind === 'window') {
          return `
            <line x1="${xStart}" y1="${y}" x2="${xEnd}" y2="${y}" stroke="#0E121A" stroke-width="${wallStroke + 2}" />
            <line x1="${xStart}" y1="${y - 2}" x2="${xEnd}" y2="${y - 2}" stroke="#38BDF8" stroke-width="2.5" />
            <line x1="${xStart}" y1="${y + 2}" x2="${xEnd}" y2="${y + 2}" stroke="#38BDF8" stroke-width="2.5" />
          `;
        }
        const dir = op.wall === 'north' ? 1 : -1;
        const arcEndY = y + dir * opPx;
        const sweepFlag = op.wall === 'north' ? 1 : 0;
        return `
          <line x1="${xStart}" y1="${y}" x2="${xEnd}" y2="${y}" stroke="#0E121A" stroke-width="${wallStroke + 3}" />
          <line x1="${xStart}" y1="${y}" x2="${xStart}" y2="${arcEndY}" stroke="#A78BFA" stroke-width="2.5" />
          <path d="M ${xStart} ${arcEndY} A ${opPx} ${opPx} 0 0 ${sweepFlag} ${xEnd} ${y}" fill="none" stroke="#A78BFA" stroke-width="1.5" stroke-dasharray="4 4" />
        `;
      }
      const x = op.wall === 'west' ? x0 : x0 + rectW;
      const yStart = y0 + centerPx - opPx / 2;
      const yEnd = y0 + centerPx + opPx / 2;
      if (op.kind === 'window') {
        return `
          <line x1="${x}" y1="${yStart}" x2="${x}" y2="${yEnd}" stroke="#0E121A" stroke-width="${wallStroke + 2}" />
          <line x1="${x - 2}" y1="${yStart}" x2="${x - 2}" y2="${yEnd}" stroke="#38BDF8" stroke-width="2.5" />
          <line x1="${x + 2}" y1="${yStart}" x2="${x + 2}" y2="${yEnd}" stroke="#38BDF8" stroke-width="2.5" />
        `;
      }
      const dir = op.wall === 'west' ? 1 : -1;
      const arcEndX = x + dir * opPx;
      const sweepFlag = op.wall === 'west' ? 0 : 1;
      return `
        <line x1="${x}" y1="${yStart}" x2="${x}" y2="${yEnd}" stroke="#0E121A" stroke-width="${wallStroke + 3}" />
        <line x1="${x}" y1="${yStart}" x2="${arcEndX}" y2="${yStart}" stroke="#A78BFA" stroke-width="2.5" />
        <path d="M ${arcEndX} ${yStart} A ${opPx} ${opPx} 0 0 ${sweepFlag} ${x} ${yEnd}" fill="none" stroke="#A78BFA" stroke-width="1.5" stroke-dasharray="4 4" />
      `;
    })
    .join('\n');

  const lenLabel = formatLength(room.length, unit);
  const widLabel = formatLength(room.width, unit);
  const hgtLabel = formatLength(room.height, unit);
  const areaLabel = formatArea(room.area, unit);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
  <rect width="${svgW}" height="${svgH}" fill="#0E121A" />
  ${gridLines.join('\n  ')}
  <rect x="20" y="20" width="${svgW - 40}" height="${svgH - 40}" fill="none" stroke="#2B3140" stroke-width="1.5" />
  <text x="38" y="48" fill="#F3F5F9" font-family="sans-serif" font-size="18" font-weight="700">${escapeXml(room.name)} — 2D Architectural Blueprint</text>
  <text x="38" y="68" fill="#788296" font-family="monospace" font-size="12">L: ${lenLabel}  W: ${widLabel}  H: ${hgtLabel}  |  Doors: ${room.doors}  Windows: ${room.windows}</text>
  <rect x="${x0}" y="${y0}" width="${rectW}" height="${rectH}" fill="rgba(59,130,246,0.08)" stroke="#60A5FA" stroke-width="${wallStroke}" />
  ${openingSvg}
  <line x1="${x0}" y1="${y0 - 32}" x2="${x0 + rectW}" y2="${y0 - 32}" stroke="#94A3B8" stroke-width="1.5" />
  <line x1="${x0}" y1="${y0 - 40}" x2="${x0}" y2="${y0 - 24}" stroke="#94A3B8" stroke-width="1.5" />
  <line x1="${x0 + rectW}" y1="${y0 - 40}" x2="${x0 + rectW}" y2="${y0 - 24}" stroke="#94A3B8" stroke-width="1.5" />
  <text x="${x0 + rectW / 2}" y="${y0 - 40}" fill="#F3F5F9" font-family="monospace" font-size="14" font-weight="600" text-anchor="middle">${lenLabel}</text>
  <line x1="${x0 - 32}" y1="${y0}" x2="${x0 - 32}" y2="${y0 + rectH}" stroke="#94A3B8" stroke-width="1.5" />
  <line x1="${x0 - 40}" y1="${y0}" x2="${x0 - 24}" y2="${y0}" stroke="#94A3B8" stroke-width="1.5" />
  <line x1="${x0 - 40}" y1="${y0 + rectH}" x2="${x0 - 24}" y2="${y0 + rectH}" stroke="#94A3B8" stroke-width="1.5" />
  <text x="${x0 - 44}" y="${y0 + rectH / 2}" fill="#F3F5F9" font-family="monospace" font-size="14" font-weight="600" text-anchor="middle" transform="rotate(-90 ${x0 - 44} ${y0 + rectH / 2})">${widLabel}</text>
  <text x="${svgW / 2}" y="${svgH / 2 - 4}" fill="#F3F5F9" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle">${areaLabel}</text>
  <text x="${svgW / 2}" y="${svgH / 2 + 18}" fill="#93C5FD" font-family="monospace" font-size="12" text-anchor="middle">FLOOR AREA · CEILING ${hgtLabel}</text>
  <text x="38" y="${svgH - 34}" fill="#788296" font-family="monospace" font-size="11">Generated by RoomScan AI · ${new Date(room.updatedAt).toLocaleDateString()}</text>
</svg>`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadSvgBlueprint(room: RoomScan, unit: MeasurementUnit): void {
  const svg = buildBlueprintSvgString(room, unit);
  triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${slugify(room.name)}_blueprint.svg`);
}

export function downloadPngBlueprint(room: RoomScan, unit: MeasurementUnit): Promise<void> {
  const svg = buildBlueprintSvgString(room, unit);
  return new Promise((resolve, reject) => {
    const img = new Image();
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1240;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) {
          reject(new Error('Failed to encode PNG'));
          return;
        }
        triggerDownload(pngBlob, `${slugify(room.name)}_blueprint.png`);
        resolve();
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to rasterize SVG blueprint'));
    };
    img.src = url;
  });
}

export function downloadCsvMeasurements(room: RoomScan): void {
  const perimeter = Number((2 * (room.length + room.width)).toFixed(2));
  const wallArea = Number((perimeter * room.height).toFixed(2));
  const rows = [
    ['Field', 'Value', 'Unit'],
    ['Room Name', `"${room.name.replace(/"/g, '""')}"`, 'text'],
    ['Length', room.length.toFixed(2), 'm'],
    ['Width', room.width.toFixed(2), 'm'],
    ['Height', room.height.toFixed(2), 'm'],
    ['Floor Area', room.area.toFixed(2), 'm^2'],
    ['Room Volume', room.volume.toFixed(2), 'm^3'],
    ['Perimeter', perimeter.toFixed(2), 'm'],
    ['Gross Wall Surface Area', wallArea.toFixed(2), 'm^2'],
    ['Doors', String(room.doors), 'count'],
    ['Windows', String(room.windows), 'count'],
    ['Capture Mode', room.captureMode, 'source'],
    ['Updated At', room.updatedAt, 'ISO-8601'],
  ];
  const csv = rows.map((r) => r.join(',')).join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${slugify(room.name)}_measurements.csv`);
}
