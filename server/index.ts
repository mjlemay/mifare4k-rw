import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import { NFC, KEY_TYPE_A, KEY_TYPE_B } from 'nfc-pcsc';
import {
  TOTAL_SECTORS,
  firstBlockOfSector,
  blocksInSector,
  sectorForBlock,
  allBlocksInSector,
} from './mifare4k.js';

const PORT = 3001;
const DEFAULT_KEY = 'FFFFFFFFFFFF';

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

// NFC state
let activeReader: any = null;
let cardUid: string | null = null;

function broadcast(msg: object) {
  const payload = JSON.stringify(msg);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// ── NFC-PCSC Setup ──────────────────────────────────────────────────────────

const nfc = new NFC();

nfc.on('reader', (reader: any) => {
  console.log(`[NFC] Reader connected: ${reader.name}`);
  activeReader = reader;
  broadcast({ type: 'reader-connected', name: reader.name });

  reader.on('card', (card: any) => {
    cardUid = card.uid;
    console.log(`[NFC] Card detected — UID: ${card.uid}`);
    broadcast({ type: 'card-detected', uid: card.uid });
  });

  reader.on('card.off', (card: any) => {
    console.log(`[NFC] Card removed — UID: ${card.uid}`);
    cardUid = null;
    broadcast({ type: 'card-removed' });
  });

  reader.on('error', (err: Error) => {
    console.error(`[NFC] Reader error:`, err.message);
  });

  reader.on('end', () => {
    console.log(`[NFC] Reader disconnected: ${reader.name}`);
    activeReader = null;
    cardUid = null;
    broadcast({ type: 'reader-disconnected' });
  });
});

nfc.on('error', (err: Error) => {
  console.error('[NFC] NFC error:', err.message);
});

// ── Helpers ─────────────────────────────────────────────────────────────────

async function authenticateAndReadBlock(
  reader: any,
  block: number,
  keyA: string,
  keyB: string,
): Promise<{ data: string | null; error?: string }> {
  // Try Key A
  try {
    await reader.authenticate(block, KEY_TYPE_A, keyA);
    const buf: Buffer = await reader.read(block, 16, 16);
    return { data: buf.toString('hex') };
  } catch {
    // Key A failed, try Key B
  }

  try {
    await reader.authenticate(block, KEY_TYPE_B, keyB);
    const buf: Buffer = await reader.read(block, 16, 16);
    return { data: buf.toString('hex') };
  } catch (err: any) {
    return { data: null, error: err?.message || 'Auth/read failed' };
  }
}

async function authenticateAndWriteBlock(
  reader: any,
  block: number,
  hexData: string,
  keyA: string,
  keyB: string,
): Promise<{ success: boolean; error?: string }> {
  const buf = Buffer.from(hexData, 'hex');
  if (buf.length !== 16) {
    return { success: false, error: 'Data must be exactly 16 bytes (32 hex chars)' };
  }

  // Try Key A
  try {
    await reader.authenticate(block, KEY_TYPE_A, keyA);
    await reader.write(block, buf, 16);
    return { success: true };
  } catch {
    // Key A failed, try Key B
  }

  try {
    await reader.authenticate(block, KEY_TYPE_B, keyB);
    await reader.write(block, buf, 16);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Auth/write failed' };
  }
}

// ── WebSocket Handler ───────────────────────────────────────────────────────

wss.on('connection', (ws) => {
  console.log('[WS] Client connected');

  // Send current state
  if (activeReader) {
    ws.send(JSON.stringify({ type: 'reader-connected', name: activeReader.name }));
  }
  if (cardUid) {
    ws.send(JSON.stringify({ type: 'card-detected', uid: cardUid }));
  }

  ws.on('message', async (raw) => {
    let msg: any;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (!activeReader) {
      ws.send(JSON.stringify({ type: 'error', message: 'No reader connected' }));
      return;
    }
    if (!cardUid) {
      ws.send(JSON.stringify({ type: 'error', message: 'No card present' }));
      return;
    }

    const keyA = msg.keyA || DEFAULT_KEY;
    const keyB = msg.keyB || DEFAULT_KEY;

    if (msg.action === 'read-all') {
      const blocks: Array<{ block: number; data: string | null; error?: string }> = [];

      for (let sector = 0; sector < TOTAL_SECTORS; sector++) {
        ws.send(JSON.stringify({ type: 'read-progress', sector, totalSectors: TOTAL_SECTORS }));

        const sectorBlocks = allBlocksInSector(sector);
        for (const block of sectorBlocks) {
          const result = await authenticateAndReadBlock(activeReader, block, keyA, keyB);
          blocks.push({ block, ...result });
        }
      }

      ws.send(JSON.stringify({ type: 'read-all-result', blocks }));
    } else if (msg.action === 'read-block') {
      const block = msg.block as number;
      const result = await authenticateAndReadBlock(activeReader, block, keyA, keyB);
      ws.send(JSON.stringify({ type: 'block-result', block, ...result }));
    } else if (msg.action === 'write-block') {
      const block = msg.block as number;
      const data = msg.data as string;
      const result = await authenticateAndWriteBlock(activeReader, block, data, keyA, keyB);
      ws.send(JSON.stringify({ type: 'write-result', block, ...result }));
    }
  });

  ws.on('close', () => {
    console.log('[WS] Client disconnected');
  });
});

// ── Start ───────────────────────────────────────────────────────────────────

server.listen(PORT, () => {
  console.log(`[Server] Listening on http://localhost:${PORT}`);
  console.log('[NFC] Waiting for reader...');
});
