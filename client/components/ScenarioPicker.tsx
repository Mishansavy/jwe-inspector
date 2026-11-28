import { SCENARIOS } from "@/lib/steps";
import type { Scenario } from "@/lib/types";

type ScenarioPickerProps = {
  value: Scenario;
  note: string | null;
  onChange: (scenario: Scenario) => void;
};

export function ScenarioPicker({ value, note, onChange }: ScenarioPickerProps) {
  return (
    <fieldset className="segmented">
      <legend className="section-heading">Scenario</legend>
      <div className="segmented-options">
        {SCENARIOS.map((scenario) => (
          <label key={scenario.id} className="segmented-option">
            <input
              type="radio"
              name="scenario"
              checked={value === scenario.id}
              onChange={() => onChange(scenario.id)}
            />
            <span>{scenario.label}</span>
          </label>
        ))}
      </div>
      {note && <p className="muted scenario-note">{note}</p>}
    </fieldset>
  );
}
