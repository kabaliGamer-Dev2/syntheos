/**
 * Dependency-free ZIP writer — STORE method (no compression) with CRC32,
 * UTF-8 filename flag and DOS timestamps. Produces a standards-compliant blob
 * that any unzip tool can open; used for the five documents + AGENTS.md.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date: Date): { time: number; date: number } {
  const year = Math.max(1980, date.getFullYear());
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime =
    (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  return { time: dosTime, date: dosDate };
}

export interface ZipFile {
  name: string;
  content: string;
}

interface PreparedEntry {
  nameBytes: Uint8Array;
  data: Uint8Array;
  crc: number;
  offset: number;
}

export function createZip(files: ZipFile[]): Blob {
  const encoder = new TextEncoder();
  const { time, date } = dosDateTime(new Date());

  const prepared: PreparedEntry[] = [];
  let localSize = 0;
  let centralSize = 0;
  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    prepared.push({ nameBytes, data, crc: crc32(data), offset: localSize });
    localSize += 30 + nameBytes.length + data.length;
    centralSize += 46 + nameBytes.length;
  }

  const total = localSize + centralSize + 22;
  const bytes = new Uint8Array(total);
  const view = new DataView(bytes.buffer);
  let position = 0;

  const writeU16 = (value: number): void => {
    view.setUint16(position, value, true);
    position += 2;
  };
  const writeU32 = (value: number): void => {
    view.setUint32(position, value, true);
    position += 4;
  };
  const writeBytes = (value: Uint8Array): void => {
    bytes.set(value, position);
    position += value.length;
  };

  // Local file headers + payload.
  for (const entry of prepared) {
    writeU32(0x04034b50);
    writeU16(20); // version needed to extract
    writeU16(0x0800); // UTF-8 filename flag
    writeU16(0); // STORE
    writeU16(time);
    writeU16(date);
    writeU32(entry.crc);
    writeU32(entry.data.length);
    writeU32(entry.data.length);
    writeU16(entry.nameBytes.length);
    writeU16(0); // extra field length
    writeBytes(entry.nameBytes);
    writeBytes(entry.data);
  }

  // Central directory.
  const centralStart = position;
  for (const entry of prepared) {
    writeU32(0x02014b50);
    writeU16(20); // version made by
    writeU16(20); // version needed
    writeU16(0x0800);
    writeU16(0);
    writeU16(time);
    writeU16(date);
    writeU32(entry.crc);
    writeU32(entry.data.length);
    writeU32(entry.data.length);
    writeU16(entry.nameBytes.length);
    writeU16(0); // extra
    writeU16(0); // comment
    writeU16(0); // disk number
    writeU16(0); // internal attributes
    writeU32(0); // external attributes
    writeU32(entry.offset);
    writeBytes(entry.nameBytes);
  }

  // End of central directory. Capture the directory's end before writing the
  // 22-byte record: `position` advances as fields are written, so deriving the
  // size afterwards would overstate it by 12 bytes.
  const centralEnd = position;
  writeU32(0x06054b50);
  writeU16(0);
  writeU16(0);
  writeU16(prepared.length);
  writeU16(prepared.length);
  writeU32(centralEnd - centralStart);
  writeU32(centralStart);
  writeU16(0);

  return new Blob([bytes], { type: "application/zip" });
}
