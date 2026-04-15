import type { BlockData } from '../hooks/useCardReader';

// Mifare 4K layout helpers (duplicated client-side for rendering)
function sectorForBlock(block: number): number {
  if (block < 128) return Math.floor(block / 4);
  return 32 + Math.floor((block - 128) / 16);
}

function isTrailerBlock(block: number): boolean {
  const sector = sectorForBlock(block);
  if (sector < 32) return block % 4 === 3;
  return (block - 128) % 16 === 15;
}

function hasNonZeroData(hex: string): boolean {
  return hex.replace(/0/g, '').length > 0;
}

interface BlockCellProps {
  block: number;
  data: BlockData | undefined;
  hasPendingChange: boolean;
  onClick: () => void;
}

export default function BlockCell({ block, data, hasPendingChange, onClick }: BlockCellProps) {
  const trailer = isTrailerBlock(block);
  const manufacturer = block === 0;

  let bg = 'bg-gray-800'; // unread
  let border = 'border-gray-700';
  let icon = '';

  if (hasPendingChange) {
    bg = 'bg-pink-900/60';
    border = 'border-pink-400/50';
    icon = '✎';
  } else if (data) {
    if (data.error) {
      bg = 'bg-red-900/60';
      border = 'border-red-500/50';
      icon = '✕';
    } else if (data.data) {
      if (manufacturer) {
        bg = 'bg-blue-900/60';
        border = 'border-blue-400/50';
        icon = '◆';
      } else if (trailer) {
        bg = 'bg-amber-900/60';
        border = 'border-amber-400/50';
        icon = '🔑';
      } else if (hasNonZeroData(data.data)) {
        bg = 'bg-teal-900/60';
        border = 'border-teal-400/50';
        icon = '■';
      } else {
        bg = 'bg-gray-800/60';
        border = 'border-gray-600/50';
        icon = '·';
      }
    }
  }

  return (
    <button
      onClick={onClick}
      title={`Block ${block}${trailer ? ' (trailer)' : ''}${manufacturer ? ' (manufacturer)' : ''}`}
      className={`w-8 h-8 ${bg} border ${border} rounded-sm flex items-center justify-center text-xs cursor-pointer hover:brightness-125 transition-all`}
    >
      {icon}
    </button>
  );
}
