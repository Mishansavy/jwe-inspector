"use client";

import { useEffect, useState } from "react";
import type { PartName } from "@/lib/jwe";

// Follows the running step so the inspector shows the part being worked on
export function usePartSelection(involved: PartName[]) {
  const [selected, setSelected] = useState<PartName>("header");

  useEffect(() => {
    if (involved.length > 0) setSelected(involved[0]);
  }, [involved]);

  return [selected, setSelected] as const;
}
