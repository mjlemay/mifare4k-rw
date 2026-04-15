import { useState } from 'react';

function sectorForBlock(block: number): number {
  if (block < 128) return Math.floor(block / 4);
  return 32 + Math.floor((block - 128) / 16);
}

function isTrailerBlock(block: number): boolean {
  const sector = sectorForBlock(block);
  if (sector < 32) return block % 4 === 3;
  return (block - 128) % 16 === 15;
}

function hexToAscii(hex: string): string {
  let result = '';
  for (let i = 0; i < hex.length; i += 2) {
    const byte = parseInt(hex.substring(i, i + 2), 16);
    result += byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : '.';
  }
  return result;
}

function formatHex(hex: string): string {
  const bytes = hex.match(/.{2}/g) || [];
  // Group in 4s with double space between groups
  const groups: string[] = [];
  for (let i = 0; i < bytes.length; i += 4) {
    groups.push(bytes.slice(i, i + 4).join(' '));
  }
  return groups.join('  ');
}

interface BlockTooltipProps {
  block: number;
  data: string | null;
  error?: string;
  onClose: () => void;
}

export default function BlockTooltip({ block, data, error, onClose }: BlockTooltipProps) {
  const [tab, setTab] = useState<'hex' | 'ascii'>('hex');
  const sector = sectorForBlock(block);
  const trailer = isTrailerBlock(block);
  const manufacturer = block === 0;

  const blockType = manufacturer ? 'Manufacturer' : trailer ? 'Trailer (Keys + Access Bits)' : 'Data';

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-gray-900 border border-gray-600 rounded-lg p-5 min-w-[420px] max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-mono text-white">
              Block {block}
              <span className="text-gray-400 text-sm ml-2">Sector {sector}</span>
            </h3>
            <span
              className={`text-xs px-2 py-0.5 rounded ${
                manufacturer
                  ? 'bg-blue-900/60 text-blue-300'
                  : trailer
                    ? 'bg-amber-900/60 text-amber-300'
                    : 'bg-gray-700 text-gray-300'
              }`}
            >
              {blockType}
            </span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl leading-none cursor-pointer">
            ✕
          </button>
        </div>

        {error ? (
          <div className="bg-red-900/30 border border-red-500/30 rounded p-3 text-red-300 text-sm font-mono">
            {error}
          </div>
        ) : data ? (
          <>
            {/* Tabs */}
            <div className="flex gap-1 mb-3">
              <button
                onClick={() => setTab('hex')}
                className={`px-3 py-1 rounded text-sm font-mono cursor-pointer ${
                  tab === 'hex' ? 'bg-teal-700 text-white' : 'bg-gray-700 text-gray-400 hover:text-white'
                }`}
              >
                HEX
              </button>
              <button
                onClick={() => setTab('ascii')}
                className={`px-3 py-1 rounded text-sm font-mono cursor-pointer ${
                  tab === 'ascii' ? 'bg-teal-700 text-white' : 'bg-gray-700 text-gray-400 hover:text-white'
                }`}
              >
                ASCII
              </button>
            </div>

            {/* Content */}
            <div className="bg-black/50 border border-gray-700 rounded p-3 font-mono text-sm">
              {tab === 'hex' ? (
                <span className="text-teal-300 tracking-wider">{formatHex(data)}</span>
              ) : (
                <span className="text-green-300 tracking-widest text-base">{hexToAscii(data)}</span>
              )}
            </div>

            {/* Raw hex (always visible in small text) */}
            {tab === 'ascii' && (
              <p className="text-xs text-gray-500 font-mono mt-2 break-all">{data}</p>
            )}
          </>
        ) : (
          <p className="text-gray-500 text-sm">No data read for this block.</p>
        )}
      </div>
    </div>
  );
}
