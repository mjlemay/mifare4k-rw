/** Mifare Classic 4K card layout helpers */

// Sectors 0-31: 4 blocks each (blocks 0-127)
// Sectors 32-39: 16 blocks each (blocks 128-255)
const SMALL_SECTOR_COUNT = 32;
const SMALL_SECTOR_BLOCKS = 4;
const LARGE_SECTOR_BLOCKS = 16;
const SMALL_SECTOR_TOTAL_BLOCKS = SMALL_SECTOR_COUNT * SMALL_SECTOR_BLOCKS; // 128

export const TOTAL_SECTORS = 40;
export const TOTAL_BLOCKS = 256;

export function blocksInSector(sector: number): number {
  return sector < SMALL_SECTOR_COUNT ? SMALL_SECTOR_BLOCKS : LARGE_SECTOR_BLOCKS;
}

export function firstBlockOfSector(sector: number): number {
  if (sector < SMALL_SECTOR_COUNT) {
    return sector * SMALL_SECTOR_BLOCKS;
  }
  return SMALL_SECTOR_TOTAL_BLOCKS + (sector - SMALL_SECTOR_COUNT) * LARGE_SECTOR_BLOCKS;
}

export function sectorForBlock(block: number): number {
  if (block < SMALL_SECTOR_TOTAL_BLOCKS) {
    return Math.floor(block / SMALL_SECTOR_BLOCKS);
  }
  return SMALL_SECTOR_COUNT + Math.floor((block - SMALL_SECTOR_TOTAL_BLOCKS) / LARGE_SECTOR_BLOCKS);
}

export function isTrailerBlock(block: number): boolean {
  const sector = sectorForBlock(block);
  const first = firstBlockOfSector(sector);
  const count = blocksInSector(sector);
  return block === first + count - 1;
}

export function allBlocksInSector(sector: number): number[] {
  const first = firstBlockOfSector(sector);
  const count = blocksInSector(sector);
  return Array.from({ length: count }, (_, i) => first + i);
}
