import type { StepDefinition } from "@/lib/steps";
import type { StepFailure, StepStatus } from "@/lib/types";

type StepItemProps = {
  index: number;
  definition: StepDefinition;
  status: StepStatus;
  output?: string;
  failure?: StepFailure | null;
};

const STATUS_LABEL: Record<StepStatus, string> = {
  pending: "Waiting",
  next: "Next",
  done: "Done",
  failed: "Failed",
};

export function StepItem({ index, definition, status, output, failure }: StepItemProps) {
  return (
    <li className={`step step-${status}`}>
      <div className="step-head">
        <span className="step-title">
          {index + 1}. {definition.title}
        </span>
        <span className="step-status">{STATUS_LABEL[status]}</span>
      </div>
      <p className="muted">{definition.description}</p>
      {status === "done" && output && <pre className="code-block step-output">{output}</pre>}
      {status === "failed" && failure && (
        <div className="step-output">
          <p className="failure">{failure.message}</p>
          <p className="muted">
            Browser error: <code>{failure.name}</code>
          </p>
        </div>
      )}
    </li>
  );
}
