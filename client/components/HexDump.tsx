const BYTES_PER_ROW = 16;
const MAX_ROWS = 12;

export function HexDump({ bytes }: { bytes: Uint8Array }) {
  const rows: string[] = [];
  for (let offset = 0; offset < bytes.length && rows.length < MAX_ROWS; offset += BYTES_PER_ROW) {
    const rowBytes = Array.from(bytes.slice(offset, offset + BYTES_PER_ROW), (byte) => byte.toString(16).padStart(2, "0"));
    rows.push(`${offset.toString(16).padStart(4, "0")}  ${rowBytes.join(" ")}`);
  }
  const hidden = bytes.length - MAX_ROWS * BYTES_PER_ROW;

  return (
    <>
      <pre className="code-block">{rows.join("\n")}</pre>
      {hidden > 0 && <p className="muted">{hidden} more bytes not shown.</p>}
    </>
  );
}
