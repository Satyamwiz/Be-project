export type WallSide = 'north' | 'east' | 'south' | 'west';

export interface WallOpening {
  id: string;
  kind: 'door' | 'window';
  wall: WallSide;
  centerMeters: number;
  widthMeters: number;
  heightMeters: number;
  sillMeters: number;
}

export function computeRoomOpenings(
  length: number,
  width: number,
  height: number,
  doors: number,
  windows: number
): WallOpening[] {
  const openings: WallOpening[] = [];
  const wallLengths: Record<WallSide, number> = {
    north: length,
    east: width,
    south: length,
    west: width,
  };

  const doorWallOrder: WallSide[] = ['south', 'west', 'east', 'north'];
  const doorCountByWall: Record<WallSide, number> = {
    north: 0,
    east: 0,
    south: 0,
    west: 0,
  };
  for (let i = 0; i < doors; i++) {
    doorCountByWall[doorWallOrder[i % doorWallOrder.length]] += 1;
  }

  const windowWallOrder: WallSide[] = ['north', 'east', 'west', 'south'];
  const windowCountByWall: Record<WallSide, number> = {
    north: 0,
    east: 0,
    south: 0,
    west: 0,
  };
  for (let i = 0; i < windows; i++) {
    windowCountByWall[windowWallOrder[i % windowWallOrder.length]] += 1;
  }

  (['north', 'east', 'south', 'west'] as WallSide[]).forEach((wall) => {
    const wallLen = wallLengths[wall];
    const dCount = doorCountByWall[wall];
    const wCount = windowCountByWall[wall];
    const totalOnWall = dCount + wCount;
    if (totalOnWall === 0) return;

    const margin = Math.min(0.45, wallLen * 0.14);
    const usable = Math.max(0.6, wallLen - margin * 2);
    const slotWidth = usable / totalOnWall;
    let slotIdx = 0;

    for (let d = 0; d < dCount; d++) {
      const center = margin + slotWidth * (slotIdx + 0.5);
      const openingW = Math.min(0.9, Math.max(0.55, slotWidth * 0.65));
      const doorH = Math.min(2.1, height - 0.25);
      openings.push({
        id: `door_${wall}_${d}`,
        kind: 'door',
        wall,
        centerMeters: Number(center.toFixed(3)),
        widthMeters: Number(openingW.toFixed(3)),
        heightMeters: Number(doorH.toFixed(3)),
        sillMeters: 0,
      });
      slotIdx += 1;
    }

    for (let w = 0; w < wCount; w++) {
      const center = margin + slotWidth * (slotIdx + 0.5);
      const openingW = Math.min(1.25, Math.max(0.6, slotWidth * 0.68));
      const sill = Math.min(0.95, height * 0.3);
      const winH = Math.min(1.25, Math.max(0.6, height - sill - 0.35));
      openings.push({
        id: `window_${wall}_${w}`,
        kind: 'window',
        wall,
        centerMeters: Number(center.toFixed(3)),
        widthMeters: Number(openingW.toFixed(3)),
        heightMeters: Number(winH.toFixed(3)),
        sillMeters: Number(sill.toFixed(3)),
      });
      slotIdx += 1;
    }
  });

  return openings;
}
