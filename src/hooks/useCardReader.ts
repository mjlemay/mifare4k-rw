import { useState, useEffect, useRef, useCallback } from 'react';

export interface BlockData {
  data: string | null; // hex string
  error?: string;
}

interface ReadProgress {
  sector: number;
  total: number;
}

export function useCardReader() {
  const [readerConnected, setReaderConnected] = useState(false);
  const [readerName, setReaderName] = useState<string | null>(null);
  const [cardPresent, setCardPresent] = useState(false);
  const [cardUid, setCardUid] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<Map<number, BlockData>>(new Map());
  const [readingProgress, setReadingProgress] = useState<ReadProgress | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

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
            // Re-read the block to update display
            ws.send(JSON.stringify({ action: 'read-block', block: msg.block }));
          }
          break;
      }
    };

    wsRef.current = ws;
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
  };
}
