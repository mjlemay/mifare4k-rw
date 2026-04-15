declare module 'nfc-pcsc' {
  import { EventEmitter } from 'events';

  export const KEY_TYPE_A: number;
  export const KEY_TYPE_B: number;

  export class NFC extends EventEmitter {
    constructor();
    on(event: 'reader', listener: (reader: Reader) => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
  }

  export class Reader extends EventEmitter {
    name: string;
    on(event: 'card', listener: (card: { uid: string; atr: Buffer }) => void): this;
    on(event: 'card.off', listener: (card: { uid: string }) => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
    on(event: 'end', listener: () => void): this;
    authenticate(blockNumber: number, keyType: number, key: string, obsolete?: boolean): Promise<void>;
    read(blockNumber: number, length: number, blockSize: number): Promise<Buffer>;
    write(blockNumber: number, data: Buffer, blockSize: number): Promise<void>;
    transmit(data: Buffer, responseMaxLength: number): Promise<Buffer>;
  }
}
