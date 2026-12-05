/** A deterministic, equal-cell-volume teaching grid. All temperatures and habitats are synthetic. */
export type Region = 'maine' | 'new-york' | 'mid-atlantic';
export type OceanScenario = 'baseline' | 'warming_only' | 'warming_plus_discharge';
export interface OceanSpecies { id: string; name: string; scientific: string; threshold: number; minDepth: number; maxDepth: number; }
export interface OceanCell { x: number; z: number; depth: number; temperature: number; plume: number; habitat: boolean; }
export const OCEAN_SPECIES: OceanSpecies[] = [
  { id: 'cod', name: 'Atlantic cod', scientific: 'Gadus morhua', threshold: 12, minDepth: 40, maxDepth: 180 },
  { id: 'lobster', name: 'American lobster', scientific: 'Homarus americanus', threshold: 18, minDepth: 20, maxDepth: 160 },
  { id: 'scallop', name: 'Atlantic sea scallop', scientific: 'Placopecten magellanicus', threshold: 15, minDepth: 40, maxDepth: 120 }
];
export const OCEAN_REGIONS: { id: Region; name: string; lon: number; lat: number; offset: number }[] = [
  { id: 'maine', name: 'Gulf of Maine / Georges Bank', lon: -68, lat: 42, offset: 0 },
  { id: 'new-york', name: 'New York Bight', lon: -73, lat: 40, offset: 1.1 },
  { id: 'mid-atlantic', name: 'Mid-Atlantic / Cape Hatteras', lon: -75, lat: 36, offset: 2.1 }
];
export function oceanGrid(region: Region, species: OceanSpecies, plumePeakC = 4.8): OceanCell[] {
  const offset = OCEAN_REGIONS.find(item => item.id === region)!.offset;
  const cells: OceanCell[] = [];
  for (let x = 0; x < 12; x++) for (let z = 0; z < 6; z++) for (let level = 0; level < 10; level++) {
    const depth = 10 + level * 20;
    const floor = 40 + x * 13 + 9 * Math.sin(z * 0.9);
    if (depth > floor) continue;
    const temperature = 16.8 + offset - depth * .055 + x * .06 + Math.sin(z * .7) * .4;
    const plume = plumePeakC * Math.exp(-((x - 2) ** 2 / 7 + (z - 2.5) ** 2 / 4 + (depth - 30) ** 2 / 9000));
    const habitat = depth >= species.minDepth && depth <= species.maxDepth && depth >= floor - 45 && x > 1;
    cells.push({ x, z, depth, temperature, plume, habitat });
  }
  return cells;
}
export function cellTemperature(cell: OceanCell, scenario: OceanScenario, discharge: boolean): number {
  return cell.temperature + (scenario === 'baseline' ? 0 : 2) + (scenario === 'warming_plus_discharge' && discharge ? cell.plume : 0);
}
export function exposure(cells: OceanCell[], threshold: number, scenario: OceanScenario, discharge = true): number | null {
  const habitat = cells.filter(cell => cell.habitat);
  if (!habitat.length) return null;
  return 100 * habitat.filter(cell => cellTemperature(cell, scenario, discharge) > threshold).length / habitat.length;
}
