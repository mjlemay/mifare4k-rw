import { useState, useEffect, useRef, useCallback } from 'react';

export interface BlockData {
  data: string | null; // hex string
  error?: string;
}

interface ReadProgress {
  sector: number;
  total: number;
}

function asciiToHex(ascii: string): string {
  let hex = '';
  for (let i = 0; i < 16; i++) {
    hex += i < ascii.length ? ascii.charCodeAt(i).toString(16).padStart(2, '0') : '00';
  }
  return hex;
}

export function useCardReader() {
  const [readerConnected, setReaderConnected] = useState(false);
  const [readerName, setReaderName] = useState<string | null>(null);
  const [cardPresent, setCardPresent] = useState(false);
  const [cardUid, setCardUid] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<Map<number, BlockData>>(new Map());
  const [readingProgress, setReadingProgress] = useState<ReadProgress | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<Map<number, string>>(new Map());
  const [writing, setWriting] = useState(false);
  const [writeProgress, setWriteProgress] = useState<{ done: number; total: number } | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const writeQueueRef = useRef<Array<{ block: number; data: string }>>([]);
  const writeTotalRef = useRef(0);

  const connect = useCallback(() => {
    const ws = new WebSocket('ws://localhost:3001');

    ws.onopen = () => {
      setWsConnected(true);
    };

    ws.onclose = () => {
      setWsConnected(false);
      setReaderConnected(false);
      setCardPresent(false);
      // Reconnect after 2s
      setTimeout(connect, 2000);
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);

      switch (msg.type) {
        case 'reader-connected':
          setReaderConnected(true);
          setReaderName(msg.name || null);
          break;
        case 'reader-disconnected':
          setReaderConnected(false);
          setReaderName(null);
          setCardPresent(false);
          setCardUid(null);
          break;
        case 'card-detected':
          setCardPresent(true);
          setCardUid(msg.uid);
          break;
        case 'card-removed':
          setCardPresent(false);
          setCardUid(null);
          break;
        case 'read-progress':
          setReadingProgress({ sector: msg.sector, total: msg.totalSectors });
          break;
        case 'read-all-result':
          setReadingProgress(null);
          setBlocks((prev) => {
            const next = new Map(prev);
            for (const b of msg.blocks) {
              next.set(b.block, { data: b.data, error: b.error });
            }
            return next;
          });
          break;
        case 'block-result':
          setBlocks((prev) => {
            const next = new Map(prev);
            next.set(msg.block, { data: msg.data, error: msg.error });
            return next;
          });
          break;
        case 'write-result':
          if (msg.success) {
            // Remove from pending changes
            setPendingChanges((prev) => {
              const next = new Map(prev);
              next.delete(msg.block);
              return next;
            });
            // Re-read the block to update display
            ws.send(JSON.stringify({ action: 'read-block', block: msg.block }));
          }
          // Process next item in write queue
          processWriteQueue();
          break;
      }
    };

    wsRef.current = ws;
  }, []);

  const processWriteQueue = useCallback(() => {
    const remaining = writeQueueRef.current.length;
    const done = writeTotalRef.current - remaining;
    setWriteProgress({ done, total: writeTotalRef.current });

    const next = writeQueueRef.current.shift();
    if (next) {
      wsRef.current?.send(JSON.stringify({ action: 'write-block', block: next.block, data: next.data }));
    } else {
      setWriting(false);
      setWriteProgress(null);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  const send = useCallback((msg: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const readAll = useCallback(() => {
    setBlocks(new Map());
    send({ action: 'read-all' });
  }, [send]);

  const readBlock = useCallback(
    (block: number) => send({ action: 'read-block', block }),
    [send],
  );

  const writeBlock = useCallback(
    (block: number, data: string) => send({ action: 'write-block', block, data }),
    [send],
  );

  const setPendingChange = useCallback((block: number, ascii: string) => {
    setPendingChanges((prev) => {
      const next = new Map(prev);
      if (ascii === '') {
        next.delete(block);
      } else {
        next.set(block, ascii);
      }
      return next;
    });
  }, []);

  const clearChanges = useCallback(() => {
    setPendingChanges(new Map());
  }, []);

  const writeAllChanges = useCallback(() => {
    if (pendingChanges.size === 0) return;

    const queue: Array<{ block: number; data: string }> = [];
    for (const [block, ascii] of pendingChanges) {
      queue.push({ block, data: asciiToHex(ascii) });
    }

    writeQueueRef.current = queue;
    writeTotalRef.current = queue.length;
    setWriting(true);
    setWriteProgress({ done: 0, total: queue.length });

    // Kick off first write
    const first = writeQueueRef.current.shift();
    if (first) {
      send({ action: 'write-block', block: first.block, data: first.data });
    }
  }, [pendingChanges, send]);

  return {
    wsConnected,
    readerConnected,
    readerName,
    cardPresent,
    cardUid,
    blocks,
    readingProgress,
    readAll,
    readBlock,
    writeBlock,
    pendingChanges,
    setPendingChange,
    clearChanges,
    writeAllChanges,
    writing,
    writeProgress,
  };
}
