import { ScenarioPicker } from "@/components/ScenarioPicker";
import { StepItem } from "@/components/StepItem";
import { STEP_DEFS } from "@/lib/steps";
import type { Scenario, StepFailure, StepStatus } from "@/lib/types";

type StepperProps = {
  scenario: Scenario;
  scenarioNote: string | null;
  completed: number;
  outputs: string[];
  failure: StepFailure | null;
  running: boolean;
  onScenarioChange: (scenario: Scenario) => void;
  onNext: () => void;
  onRunAll: () => void;
  onReset: () => void;
};

function statusOf(index: number, completed: number, failure: StepFailure | null): StepStatus {
  if (failure?.stepIndex === index) return "failed";
  if (index < completed) return "done";
  if (index === completed && !failure) return "next";
  return "pending";
}

export function Stepper({ scenario, scenarioNote, completed, outputs, failure, running, onScenarioChange, onNext, onRunAll, onReset }: StepperProps) {
  const finished = completed >= STEP_DEFS.length || failure !== null;

  return (
    <div className="panel">
      <h2 className="section-heading">Decrypt it by hand</h2>
      <p className="muted">The same algorithm jose runs for you, written out so each step is visible.</p>

      <ScenarioPicker value={scenario} note={scenarioNote} onChange={onScenarioChange} />

      <ol className="steps">
        {STEP_DEFS.map((definition, index) => (
          <StepItem
            key={definition.id}
            index={index}
            definition={definition}
            status={statusOf(index, completed, failure)}
            output={outputs[index]}
            failure={failure}
          />
        ))}
      </ol>

      <div className="button-row">
        {!finished && (
          <>
            <button type="button" className="button button-primary" onClick={onNext} aria-busy={running}>
              Next step
            </button>
            <button type="button" className="button" onClick={onRunAll}>
              Run all
            </button>
          </>
        )}
        {(completed > 0 || failure) && (
          <button type="button" className="button" onClick={onReset}>
            Start over
          </button>
        )}
      </div>
    </div>
  );
}
