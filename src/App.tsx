import { useCardReader } from './hooks/useCardReader';
import CardMap from './components/CardMap';

export default function App() {
  const {
    wsConnected,
    readerConnected,
    readerName,
    cardPresent,
    cardUid,
    blocks,
    readingProgress,
    readAll,
    pendingChanges,
    setPendingChange,
    writeAllChanges,
    writing,
    writeProgress,
  } = useCardReader();

  const reading = readingProgress !== null;
  const busy = reading || writing;
  const changeCount = pendingChanges.size;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6 font-mono">
      {/* Header */}
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6 tracking-wider">
          MIFARE 4K <span className="text-teal-400">R/W</span>
        </h1>

        {/* Status bar */}
        <div className="flex items-center gap-6 mb-6 text-sm">
          {/* WS connection */}
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-green-400' : 'bg-red-400'}`} />
            <span className="text-gray-400">{wsConnected ? 'Server connected' : 'Server offline'}</span>
          </div>

          {/* Reader */}
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${readerConnected ? 'bg-green-400' : 'bg-gray-600'}`} />
            <span className="text-gray-400">
              {readerConnected ? readerName || 'Reader connected' : 'No reader'}
            </span>
          </div>

          {/* Card */}
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${cardPresent ? 'bg-teal-400' : 'bg-gray-600'}`} />
            <span className={cardPresent ? 'text-teal-300' : 'text-gray-500'}>
              {cardPresent ? `UID: ${cardUid}` : 'No card'}
            </span>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={readAll}
            disabled={!cardPresent || busy}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-600 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded text-sm tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {reading ? 'READING...' : 'READ ALL'}
          </button>

          <button
            onClick={writeAllChanges}
            disabled={changeCount === 0 || !cardPresent || busy}
            className="px-4 py-2 bg-pink-700 hover:bg-pink-600 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded text-sm tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {writing ? 'WRITING...' : `WRITE ALL CHANGES${changeCount > 0 ? ` (${changeCount})` : ''}`}
          </button>

          {reading && readingProgress && (
            <div className="flex items-center gap-3 text-sm text-gray-400">
              <div className="w-48 h-2 bg-gray-800 rounded overflow-hidden">
                <div
                  className="h-full bg-teal-500 transition-all duration-200"
                  style={{ width: `${((readingProgress.sector + 1) / readingProgress.total) * 100}%` }}
                />
              </div>
              <span>Sector {readingProgress.sector + 1}/{readingProgress.total}</span>
            </div>
          )}

          {writing && writeProgress && (
            <div className="flex items-center gap-3 text-sm text-gray-400">
              <div className="w-48 h-2 bg-gray-800 rounded overflow-hidden">
                <div
                  className="h-full bg-pink-500 transition-all duration-200"
                  style={{ width: `${(writeProgress.done / writeProgress.total) * 100}%` }}
                />
              </div>
              <span>Block {writeProgress.done}/{writeProgress.total}</span>
            </div>
          )}

          {blocks.size > 0 && !busy && (
            <span className="text-xs text-gray-500">
              {blocks.size} blocks read
            </span>
          )}
        </div>

        {/* Card map */}
        <CardMap
          blocks={blocks}
          pendingChanges={pendingChanges}
          onStageChange={setPendingChange}
          onClearChange={(block) => setPendingChange(block, '')}
        />
      </div>
    </div>
  );
}
