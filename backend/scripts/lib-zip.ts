import { crc32, deflateRawSync } from "node:zlib";

export interface ZipEntry {
  /** Path inside the archive, with forward slashes. */
  name: string;
  content: Buffer;
}

/** 1 January 1980, the first day a zip knows: the same files then always give the same archive. */
const DOS_DATE = 0x0021;
/** Readable by everybody: Lambda runs the function as a user of its own. */
const FILE_MODE = 0o100644;
const UTF8_NAMES = 0x0800;
const DEFLATE = 8;

/** A plain zip archive (no zip64: under 65,536 files and 4 GB). */
export function zip(entries: readonly ZipEntry[]): Buffer {
  if (entries.length > 0xffff) throw new Error("Too many files for a plain zip archive");
  const files: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const { name, content } of [...entries].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const path = Buffer.from(name);
    const packed = deflateRawSync(content, { level: 9 });
    // The same 26 bytes stand before each file and again in the directory at the end.
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE(UTF8_NAMES, 2);
    common.writeUInt16LE(DEFLATE, 4);
    common.writeUInt16LE(DOS_DATE, 8);
    common.writeUInt32LE(crc32(content), 10);
    common.writeUInt32LE(packed.length, 14);
    common.writeUInt32LE(content.length, 18);
    common.writeUInt16LE(path.length, 22);

    const head = Buffer.from([0x50, 0x4b, 3, 4]);
    files.push(head, common, path, packed);

    const madeBy = Buffer.from([20, 3]); // version 2.0, Unix
    const rest = Buffer.alloc(14);
    rest.writeUInt32LE((FILE_MODE << 16) >>> 0, 6);
    rest.writeUInt32LE(offset, 10);
    directory.push(Buffer.from([0x50, 0x4b, 1, 2]), madeBy, common, rest, path);
    offset += head.length + common.length + path.length + packed.length;
  }
  const list = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(list.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...files, list, end]);
}
