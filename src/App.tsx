import { useEffect } from "react";
import { APP_BODY_CLASS, LANDING_BODY_CLASS } from "@/app/body-classes";
import { useApp } from "@/app/store";
import { PAGE_HASH, useRoute, type PageId } from "@/app/routes";
import { Footer } from "@/components/Footer";
import { Icon } from "@/components/Icon";
import { MarketingHeader } from "@/components/MarketingHeader";
import { StageHeader } from "@/components/StageHeader";
import ConfigurePage from "@/pages/ConfigurePage";
import DeepDivePage from "@/pages/DeepDivePage";
import DocumentsPage from "@/pages/DocumentsPage";
import IdeasPage from "@/pages/IdeasPage";
import LandingPage from "@/pages/LandingPage";

function Gate({
  heading,
  body,
  cta,
  target,
  navigate,
}: {
  heading: string;
  body: string;
  cta: string;
  target: PageId;
  navigate: (page: PageId) => void;
}) {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1 w-full mx-auto px-space-4 sm:px-space-6 lg:px-space-8 py-space-6 focus:outline-none">
      <div className="max-w-2xl mx-auto bg-surface-container-lowest border border-outline-variant rounded-xl p-space-6 sm:p-space-8 mt-space-8">
        <span className="inline-flex items-center gap-space-2 px-space-2 py-space-1 rounded-sm bg-pale-sage text-primary font-label text-label-sm">
          <Icon name="alert-circle" className="w-3.5 h-3.5" />
          Nothing to show yet
        </span>
        <h1 className="font-headline text-headline-md text-on-surface mt-space-3">{heading}</h1>
        <p className="font-body text-body-md text-on-surface-variant mt-space-2">{body}</p>
        <a
          href={PAGE_HASH[target]}
          onClick={(event) => {
            event.preventDefault();
            navigate(target);
          }}
          className="mt-space-6 inline-flex items-center gap-space-2 px-space-4 py-space-2 rounded-lg bg-primary text-on-primary font-label text-label-md hover:bg-deep-forest transition-colors duration-state-change"
        >
          <span>{cta}</span>
          <Icon name="arrow-right" className="w-4 h-4" strokeWidth={2} />
        </a>
      </div>
    </main>
  );
}

export default function App() {
  const { page, navigate } = useRoute();
  const { generated, selectedIdea } = useApp();

  useEffect(() => {
    document.body.className = page === "landing" ? LANDING_BODY_CLASS : APP_BODY_CLASS;
  }, [page]);

  const renderPage = () => {
    if (page === "landing") return <LandingPage />;

    if (page === "configure") return <ConfigurePage />;

    if (page === "ideas") {
      return <IdeasPage />;
    }

    if (page === "deep-dive") {
      if (!generated || !selectedIdea) {
        return (
          <Gate
            heading="No project selected"
            body="The deep dive opens for the idea you select on Three Ideas. Generate the three ideas first, then choose one."
            cta={generated ? "Open Three Ideas" : "Configure the atelier"}
            target={generated ? "ideas" : "configure"}
            navigate={navigate}
          />
        );
      }
      return <DeepDivePage />;
    }

    if (!generated || !selectedIdea) {
      return (
        <Gate
          heading="No blueprint to document"
          body="The five documents are written for a selected project and its live context. Generate ideas, open a deep dive, then come back here."
          cta={generated ? "Open Three Ideas" : "Configure the atelier"}
          target={generated ? "ideas" : "configure"}
          navigate={navigate}
        />
      );
    }
    return <DocumentsPage />;
  };

  return (
    <>
      <a
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          const main = document.getElementById("main-content");
          if (!main) return;
          main.scrollIntoView({ block: "start" });
          main.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-space-4 focus:py-space-2 focus:rounded-lg focus:bg-primary focus:text-on-primary focus:font-label focus:text-label-md"
      >
        Skip to content
      </a>
      <div className="min-h-screen flex flex-col">
        {page === "landing" ? <MarketingHeader navigate={navigate} /> : <StageHeader active={page} navigate={navigate} />}
        {page !== "landing" && <div aria-hidden="true" className="h-14 shrink-0" />}
        {renderPage()}
        {page !== "landing" && (
          <Footer label="Discover → Evaluate → Select → Understand → Plan → Document → Build" />
        )}
      </div>
    </>
  );
}
