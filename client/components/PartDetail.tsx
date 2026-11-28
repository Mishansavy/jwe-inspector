import { useMemo } from "react";
import { HexDump } from "@/components/HexDump";
import { PART_NOTES, type PartName, type TokenParts } from "@/lib/jwe";
import { base64UrlToBytes } from "@/lib/jweManual";

type PartDetailProps = {
  name: PartName;
  parts: TokenParts;
};

export function PartDetail({ name, parts }: PartDetailProps) {
  const bytes = useMemo(() => base64UrlToBytes(parts[name]), [name, parts]);
  const headerJson = useMemo(() => {
    if (name !== "header") return null;
    try {
      return JSON.stringify(JSON.parse(new TextDecoder().decode(bytes)), null, 2);
    } catch {
      return null;
    }
  }, [name, bytes]);

  return (
    <div className="part-detail">
      <p>{PART_NOTES[name].note}</p>
      {headerJson ? <pre className="code-block">{headerJson}</pre> : <HexDump bytes={bytes} />}
    </div>
  );
}
