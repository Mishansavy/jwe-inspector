import type { PoemPayload } from "@/lib/types";

export function PoemView({ payload }: { payload: PoemPayload }) {
  return (
    <article>
      <h2 className="poem-title">{payload.title}</h2>
      {payload.author && <p className="poem-author muted">by {payload.author}</p>}
      <p className="poem-body">{payload.poem}</p>
    </article>
  );
}
