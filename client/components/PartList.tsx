import type { CSSProperties } from "react";
import { PART_NAMES, PART_NOTES, base64UrlByteLength, type PartName, type TokenParts } from "@/lib/jwe";

type PartListProps = {
  parts: TokenParts;
  selected: PartName;
  onSelect: (name: PartName) => void;
};

export function PartList({ parts, selected, onSelect }: PartListProps) {
  const sizes = PART_NAMES.map((name) => base64UrlByteLength(parts[name]));
  const largest = Math.max(...sizes);

  return (
    <ul className="part-list">
      {PART_NAMES.map((name, position) => {
        const barWidth = Math.max(2, Math.round((sizes[position] / largest) * 100));
        return (
          <li key={name}>
            <button
              type="button"
              className="part-row"
              aria-pressed={selected === name}
              onClick={() => onSelect(name)}
            >
              <span className="part-index">{position + 1}</span>
              <span className="part-name">{PART_NOTES[name].title}</span>
              <span className="part-bytes">{sizes[position]} bytes</span>
              <span
                className={`part-bar bar-${name}`}
                style={{ "--bar-width": `${barWidth}%` } as CSSProperties}
                aria-hidden="true"
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
