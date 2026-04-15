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
  const groups: string[] = [];
  for (let i = 0; i < bytes.length; i += 4) {
    groups.push(bytes.slice(i, i + 4).join(' '));
  }
  return groups.join('  ');
}

type Tab = 'hex' | 'ascii' | 'change';

interface BlockTooltipProps {
  block: number;
  data: string | null;
  error?: string;
  pendingValue: string | undefined;
  onStageChange: (value: string) => void;
  onClearChange: () => void;
  onClose: () => void;
}

export default function BlockTooltip({ block, data, error, pendingValue, onStageChange, onClearChange, onClose }: BlockTooltipProps) {
  const [tab, setTab] = useState<Tab>('hex');
  const [inputValue, setInputValue] = useState(pendingValue || '');
  const sector = sectorForBlock(block);
  const trailer = isTrailerBlock(block);
  const manufacturer = block === 0;
  const canWrite = !trailer && !manufacturer;

  const blockType = manufacturer ? 'Manufacturer' : trailer ? 'Trailer (Keys + Access Bits)' : 'Data';

  const handleStage = () => {
    if (inputValue.trim()) {
      onStageChange(inputValue);
    }
    onClose();
  };

  const handleClear = () => {
    onClearChange();
    setInputValue('');
  };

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
        ) : (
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
              {canWrite && (
                <button
                  onClick={() => setTab('change')}
                  className={`px-3 py-1 rounded text-sm font-mono cursor-pointer ${
                    tab === 'change' ? 'bg-pink-700 text-white' : 'bg-gray-700 text-gray-400 hover:text-white'
                  }`}
                >
                  CHANGE
                </button>
              )}
            </div>

            {/* Content */}
            {tab === 'hex' && data && (
              <div className="bg-black/50 border border-gray-700 rounded p-3 font-mono text-sm">
                <span className="text-teal-300 tracking-wider">{formatHex(data)}</span>
              </div>
            )}

            {tab === 'ascii' && data && (
              <>
                <div className="bg-black/50 border border-gray-700 rounded p-3 font-mono text-sm">
                  <span className="text-green-300 tracking-widest text-base">{hexToAscii(data)}</span>
                </div>
                <p className="text-xs text-gray-500 font-mono mt-2 break-all">{data}</p>
              </>
            )}

            {tab === 'change' && canWrite && (
              <div className="flex flex-col gap-3">
                <div className="bg-black/50 border border-pink-700/40 rounded p-3">
                  <input
                    type="text"
                    maxLength={16}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Enter up to 16 chars"
                    className="w-full bg-transparent text-pink-300 font-mono text-base tracking-wider outline-none placeholder-gray-600"
                    autoFocus
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500 font-mono">{inputValue.length}/16</span>
                  <div className="flex gap-2">
                    {pendingValue && (
                      <button
                        onClick={handleClear}
                        className="px-3 py-1 rounded text-sm font-mono bg-gray-700 text-gray-300 hover:text-white cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      onClick={handleStage}
                      disabled={!inputValue.trim()}
                      className="px-3 py-1 rounded text-sm font-mono bg-pink-700 text-white hover:bg-pink-600 disabled:bg-gray-700 disabled:text-gray-500 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Stage Change
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!data && tab !== 'change' && (
              <p className="text-gray-500 text-sm">No data read for this block.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
