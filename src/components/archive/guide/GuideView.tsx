import ViewHeader from "@/components/archive/shell/ViewHeader";

const CAPABILITIES = [
  "Explainable ranking — the fit reason names your actual interests and skills, not a number.",
  "Roadmap scaled to your weeks — exactly the time you said you have.",
  "Mentor chat grounded in your saved idea — scope, skills, stack, timeline, improvements, viva prep.",
  "One managed provider — generation runs on the configured NVIDIA model. No key is entered or stored in this browser.",
  "Never a dead demo — if the AI is unavailable, a deterministic template engine answers and the interface says so.",
  "Honest limits — saving and the mentor depend on server-side workspace storage; without it they fail visibly instead of pretending.",
];

const CONTENT_SECTIONS = [
  { numeral: "01", title: "What SYNTH EOS does" },
  { numeral: "02", title: "What it is capable of" },
  { numeral: "03", title: "Who it is for" },
];

/**
 * The preserved explainer, corrected for the managed-provider policy and
 * honest limitations. Read-mode essay: one measure, numbered rules, no cards.
 */
export default function GuideView() {
  return (
    <div className="if-view if-guide">
      <ViewHeader
        meta="05 / GUIDE"
        title="Guide"
        lead="What the atelier does, what it can and cannot do, and who it is for — in the product's own words."
      />

      <div className="if-grid if-guide__body">
        <aside className="if-guide__contents" aria-label="Contents">
          <p className="if-guide__contents-plate">Contents</p>
          <ol className="if-guide__contents-list">
            {CONTENT_SECTIONS.map((section) => (
              <li key={section.numeral}>
                <span className="if-guide__contents-num">{section.numeral}</span>
                {section.title}
              </li>
            ))}
          </ol>
          <p className="if-guide__contents-note">
            This page is static documentation. Nothing here is generated.
          </p>
        </aside>

        <div className="if-guide__essay">
          <section className="if-guide__section" id="if-guide-what" aria-labelledby="if-guide-what-title">
            <div className="if-guide__rule">
              <span className="if-section__tab" aria-hidden="true">
                01
              </span>
            </div>
            <h2 className="if-guide__title" id="if-guide-what-title">
              What SYNTH EOS does
            </h2>
            <p className="if-prose">
              You enter your interests, optionally your existing skills, and how many weeks you have.
              SYNTH EOS returns three ranked project ideas, each fully specified — problem, features,
              tech stack, difficulty, duration — with the reason for its rank shown by name, plus a
              week-by-week build order you can actually finish.
            </p>
          </section>

          <section
            className="if-guide__section"
            id="if-guide-can"
            aria-labelledby="if-guide-can-title"
          >
            <div className="if-guide__rule">
              <span className="if-section__tab" aria-hidden="true">
                02
              </span>
            </div>
            <h2 className="if-guide__title" id="if-guide-can-title">
              What it is capable of
            </h2>
            <ol className="if-guide__ledger">
              {CAPABILITIES.map((capability, index) => (
                <li key={capability} className="if-guide__ledger-row">
                  <span className="if-guide__ledger-num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{capability}</span>
                </li>
              ))}
            </ol>
          </section>

          <section
            className="if-guide__section"
            id="if-guide-who"
            aria-labelledby="if-guide-who-title"
          >
            <div className="if-guide__rule">
              <span className="if-section__tab" aria-hidden="true">
                03
              </span>
            </div>
            <h2 className="if-guide__title" id="if-guide-who-title">
              Who it is for
            </h2>
            <p className="if-prose">
              Final-year CS/IT students with one semester who need a feasible idea they can defend —
              and the guide or examiner who needs to see the reasoning behind a choice.
            </p>
            <p className="if-prose">
              The workspace is deliberately in-memory: a reload starts a fresh sheet, and only the
              session id survives. Saving an idea and asking the mentor require the server's
              workspace storage; the Settings view shows its live state, and the interface reports
              failures instead of hiding them.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
