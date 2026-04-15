import { useState } from 'react';
import type { BlockData } from '../hooks/useCardReader';
import BlockCell from './BlockCell';
import BlockTooltip from './BlockTooltip';

const TOTAL_SECTORS = 40;

function firstBlockOfSector(sector: number): number {
  if (sector < 32) return sector * 4;
  return 128 + (sector - 32) * 16;
}

function blocksInSector(sector: number): number {
  return sector < 32 ? 4 : 16;
}

interface CardMapProps {
  blocks: Map<number, BlockData>;
  pendingChanges: Map<number, string>;
  onStageChange: (block: number, value: string) => void;
  onClearChange: (block: number) => void;
}

export default function CardMap({ blocks, pendingChanges, onStageChange, onClearChange }: CardMapProps) {
  const [selectedBlock, setSelectedBlock] = useState<number | null>(null);

  const sectors = Array.from({ length: TOTAL_SECTORS }, (_, i) => i);

  const selectedData = selectedBlock !== null ? blocks.get(selectedBlock) : undefined;

  return (
    <div className="flex flex-col gap-0.5">
      {/* Header labels */}
      <div className="flex items-center gap-4 mb-2 text-xs text-gray-500 font-mono">
        <span className="w-16 text-right">Sector</span>
        <span>Blocks</span>
      </div>

      {/* Small sectors (0-31) */}
      {sectors.filter((s) => s < 32).map((sector) => {
        const first = firstBlockOfSector(sector);
        const count = blocksInSector(sector);
        return (
          <div key={sector} className="flex items-center gap-4">
            <span className="w-16 text-right text-xs text-gray-500 font-mono">{sector}</span>
            <div className="flex gap-0.5">
              {Array.from({ length: count }, (_, i) => {
                const block = first + i;
                return (
                  <BlockCell
                    key={block}
                    block={block}
                    data={blocks.get(block)}
                    hasPendingChange={pendingChanges.has(block)}
                    onClick={() => setSelectedBlock(block)}
                  />
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Divider */}
      <div className="border-t border-gray-700 my-3" />
      <p className="text-xs text-gray-500 font-mono mb-1 ml-20">Large sectors (16 blocks each)</p>

      {/* Large sectors (32-39) */}
      {sectors.filter((s) => s >= 32).map((sector) => {
        const first = firstBlockOfSector(sector);
        const count = blocksInSector(sector);
        return (
          <div key={sector} className="flex items-center gap-4">
            <span className="w-16 text-right text-xs text-gray-500 font-mono">{sector}</span>
            <div className="flex gap-0.5">
              {Array.from({ length: count }, (_, i) => {
                const block = first + i;
                return (
                  <BlockCell
                    key={block}
                    block={block}
                    data={blocks.get(block)}
                    hasPendingChange={pendingChanges.has(block)}
                    onClick={() => setSelectedBlock(block)}
                  />
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Legend */}
      <div className="flex gap-4 mt-4 text-xs text-gray-400 font-mono flex-wrap">
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-gray-800 border border-gray-700 rounded-sm inline-block" /> Unread</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-teal-900/60 border border-teal-400/50 rounded-sm inline-block" /> Data</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-gray-800/60 border border-gray-600/50 rounded-sm inline-block" /> Zeros</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-amber-900/60 border border-amber-400/50 rounded-sm inline-block" /> Trailer</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-blue-900/60 border border-blue-400/50 rounded-sm inline-block" /> Manufacturer</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-900/60 border border-red-500/50 rounded-sm inline-block" /> Error</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-pink-900/60 border border-pink-400/50 rounded-sm inline-block" /> Pending Write</span>
      </div>

      {/* Tooltip */}
      {selectedBlock !== null && (
        <BlockTooltip
          block={selectedBlock}
          data={selectedData?.data ?? null}
          error={selectedData?.error}
          pendingValue={pendingChanges.get(selectedBlock)}
          onStageChange={(value) => onStageChange(selectedBlock, value)}
          onClearChange={() => onClearChange(selectedBlock)}
          onClose={() => setSelectedBlock(null)}
        />
      )}
    </div>
  );
}
