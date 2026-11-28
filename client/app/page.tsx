"use client";

import { PartDetail } from "@/components/PartDetail";
import { PartList } from "@/components/PartList";
import { PoemView } from "@/components/PoemView";
import { Stepper } from "@/components/Stepper";
import { TokenView } from "@/components/TokenView";
import { TopBar } from "@/components/TopBar";
import { useDecryption } from "@/hooks/useDecryption";
import { useJweSession } from "@/hooks/useJweSession";
import { usePartSelection } from "@/hooks/usePartSelection";
import { STEP_DEFS, describeScenario } from "@/lib/steps";

export default function Home() {
  const session = useJweSession();
  const decryption = useDecryption(session.parts, session.privateKey);

  const focusStep = decryption.failure?.stepIndex ?? Math.min(decryption.completed, STEP_DEFS.length - 1);
  const involved = STEP_DEFS[focusStep].involves;
  const [selected, setSelected] = usePartSelection(involved);

  return (
    <>
      <TopBar status={session.status} kid={session.kid} />
      <main className="shell">
        {session.error && <p className="error">{session.error}</p>}

        {decryption.workingParts && (
          <>
            <section className="area-token">
              <h2 className="section-heading">Token</h2>
              <TokenView
                parts={decryption.workingParts}
                selected={selected}
                involved={involved}
                markIndex={decryption.markIndex}
                onSelect={setSelected}
              />
            </section>

            <section className="area-stepper">
              <Stepper
                scenario={decryption.scenario}
                scenarioNote={describeScenario(
                  decryption.scenario,
                  decryption.original,
                  decryption.workingParts,
                  decryption.markIndex
                )}
                completed={decryption.completed}
                outputs={decryption.outputs}
                failure={decryption.failure}
                running={decryption.running}
                onScenarioChange={decryption.selectScenario}
                onNext={decryption.runNext}
                onRunAll={decryption.runAll}
                onReset={decryption.reset}
              />
            </section>

            <section className="area-inspector">
              <h2 className="section-heading">Parts</h2>
              <PartList parts={decryption.workingParts} selected={selected} onSelect={setSelected} />
              <PartDetail name={selected} parts={decryption.workingParts} />
            </section>
          </>
        )}

        {decryption.payload && (
          <section className="area-payload">
            <PoemView payload={decryption.payload} />
          </section>
        )}
      </main>
    </>
  );
}
