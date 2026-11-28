import { Fragment, useEffect, useRef } from "react";
import { PART_NAMES, type PartName, type TokenParts } from "@/lib/jwe";

type TokenViewProps = {
  parts: TokenParts;
  selected: PartName;
  involved: PartName[];
  markIndex?: number;
  onSelect: (name: PartName) => void;
};

export function TokenView({ parts, selected, involved, markIndex, onSelect }: TokenViewProps) {
  const markRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    markRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [markIndex]);

  return (
    <div className="token">
      {PART_NAMES.map((name, position) => {
        const text = parts[name];
        const marked = name === "ciphertext" && markIndex !== undefined;
        const classes = ["segment", `segment-${name}`, involved.includes(name) ? "is-involved" : ""].join(" ");
        return (
          <Fragment key={name}>
            {position > 0 && <span className="token-dot">.</span>}
            <button type="button" className={classes} aria-pressed={selected === name} onClick={() => onSelect(name)}>
              {marked ? (
                <>
                  {text.slice(0, markIndex)}
                  <span className="token-mark" ref={markRef}>
                    {text[markIndex]}
                  </span>
                  {text.slice(markIndex + 1)}
                </>
              ) : (
                text
              )}
            </button>
          </Fragment>
        );
      })}
    </div>
  );
}
