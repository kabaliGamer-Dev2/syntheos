import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { generateDocDocument, getDocPlan, researchIdea, streamIdeas, toFailure } from "@/lib/api";
import { DOC_PLAN, type DocKey } from "@/lib/docs";
import { buildAgentsMd } from "@/lib/agents-md";
import { createSavedProject, readSavedProjects, writeSavedProjects, type SavedProject } from "@/lib/saved";
import type { ClientIdea } from "@/lib/types";
import type { GeneratedResult } from "@/lib/workspace";
import { configureToEngine, configureToProfile } from "@/app/mapping";
import {
  DEFAULT_CONFIGURE,
  initialDocs,
  initialStream,
  type AppContextValue,
  type AppSnapshot,
  type ConfigureForm,
  type DocEntry,
  type ResearchEntry,
  type StreamView,
} from "@/app/types";

// v6: nothing is preselected in the configure form; discard older snapshots that carried defaults.
const STORAGE_KEY = "syntheos.atelier.v6";
const DOC_KEYS = DOC_PLAN.map((spec) => spec.key);

/** A document is usable when it has content and is not mid-regeneration. */
function hasUsableDoc(entry: DocEntry | undefined): entry is DocEntry & { content: string } {
  return Boolean(entry && entry.status !== "running" && entry.content && entry.content.trim().length > 0);
}

function fallbackPlan() {
  return DOC_PLAN.map((spec) => ({
    file: spec.file,
    key: spec.key,
    label: spec.label,
    title: spec.title,
    purpose: spec.purpose,
  }));
}

function restoreSnapshot(): AppSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppSnapshot>;
    if (!parsed || typeof parsed !== "object" || !parsed.configure) return null;

    // A request that was in flight when the page reloaded (or the server restarted)
    // can never finish — restore it as an interrupted error so the visitor can retry.
    const restoredResearch = parsed.research
      ? parsed.research.status === "running"
        ? {
            ...parsed.research,
            status: "error" as const,
            error: "The previous research request was interrupted. Run research again.",
          }
        : parsed.research
      : null;
    const restoredDocs = initialDocs(DOC_KEYS);
    for (const key of DOC_KEYS) {
      const entry = parsed.docs?.[key];
      if (!entry) continue;
      restoredDocs[key] =
        entry.status === "running"
          ? {
              status: "error",
              content: entry.content ?? null,
              source: entry.source ?? null,
              error: "Generation was interrupted before it finished. Try again.",
              elapsedMs: entry.elapsedMs ?? null,
            }
          : entry;
    }

    return {
      configure: { ...DEFAULT_CONFIGURE, ...parsed.configure },
      generated: parsed.generated ?? null,
      selectedIdeaId: parsed.selectedIdeaId ?? null,
      research: restoredResearch,
      docs: restoredDocs,
      agentsMd: parsed.agentsMd ?? null,
    };
  } catch {
    return null;
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const restored = useMemo(restoreSnapshot, []);
  const [configure, setConfigure] = useState<ConfigureForm>(restored?.configure ?? DEFAULT_CONFIGURE);
  const [generated, setGenerated] = useState<GeneratedResult | null>(restored?.generated ?? null);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(restored?.selectedIdeaId ?? null);
  const [research, setResearch] = useState<ResearchEntry | null>(restored?.research ?? null);
  const [docs, setDocs] = useState<Record<DocKey, DocEntry>>(restored?.docs ?? initialDocs(DOC_KEYS));
  const [agentsMd, setAgentsMd] = useState<string | null>(restored?.agentsMd ?? null);
  const [stream, setStream] = useState<StreamView>(initialStream);
  const [docPlan, setDocPlan] = useState(fallbackPlan);
  const [docsRunning, setDocsRunning] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() => readSavedProjects());

  const abortRef = useRef<AbortController | null>(null);
  const docsRunningRef = useRef(false);
  const researchRunningRef = useRef(false);
  // Identity tokens: in-flight jobs capture them and discard results once the
  // selection/generation they belonged to has changed.
  // `jobTokenRef` versions the selected-idea context (research/docs);
  // `generationJobRef` versions generation alone, so placing an idea never
  // silently kills a live stream.
  const jobTokenRef = useRef(0);
  const generationJobRef = useRef(0);
  const researchJobRef = useRef(0);
  const docsJobRef = useRef(0);
  const stateRef = useRef({ generated, selectedIdeaId, docs, research });
  stateRef.current = { generated, selectedIdeaId, docs, research };

  // Server is the source of truth for the document contract.
  useEffect(() => {
    let cancelled = false;
    void getDocPlan()
      .then((plan) => {
        if (cancelled || plan.length === 0) return;
        setDocPlan(plan.map((item) => item.spec));
      })
      .catch(() => {
        /* keep the shared fallback plan; generation still uses server routes */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Session persistence: work survives a reload, nothing is stored on a server.
  // Debounced so typing in Configure does not re-serialize every document per keystroke.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        const snapshot: AppSnapshot = { configure, generated, selectedIdeaId, research, docs, agentsMd };
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        /* storage full or unavailable — the workspace simply stays in memory */
      }
    }, 200);
    return () => window.clearTimeout(handle);
  }, [configure, generated, selectedIdeaId, research, docs, agentsMd]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  const updateConfigure = useCallback((patch: Partial<ConfigureForm>) => {
    setConfigure((current) => ({ ...current, ...patch }));
  }, []);

  const generate = useCallback(async (): Promise<boolean> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    // A new generation invalidates any research/document jobs still in flight.
    jobTokenRef.current += 1;
    researchJobRef.current += 1;
    docsJobRef.current += 1;
    researchRunningRef.current = false;
    docsRunningRef.current = false;
    setDocsRunning(false);
    // Those invalidated jobs can never finish — settle their state so the UI
    // is not stuck on "running" if this generation fails or is cancelled.
    setResearch((previous) =>
      previous?.status === "running"
        ? { ...previous, status: "error", error: "Research was interrupted by a new generation. Run research again." }
        : previous,
    );
    setDocs((current) => {
      let changed = false;
      const next = { ...current };
      for (const key of DOC_KEYS) {
        const entry = current[key];
        if (entry?.status === "running") {
          next[key] = {
            ...entry,
            status: "error",
            error: "Generation was interrupted by a new generation. Try again.",
          };
          changed = true;
        }
      }
      return changed ? next : current;
    });
    generationJobRef.current += 1;
    const token = generationJobRef.current;
    const stale = () => generationJobRef.current !== token;
    const profile = configureToProfile(configure);
    const engine = configureToEngine();
    setStream({ ...initialStream(), status: "streaming", phaseLabel: "Reading the brief" });
    try {
      const result = await streamIdeas(
        profile,
        engine,
        null,
        {
          onPhase: (_stage, label) => {
            if (stale()) return;
            setStream((current) => ({
              ...current,
              phaseLabel: label,
              phases: current.phases.includes(label) ? current.phases : [...current.phases, label],
            }));
          },
          onReasoning: (text) => {
            if (stale()) return;
            setStream((current) => ({ ...current, reasoningChars: current.reasoningChars + text.length }));
          },
          onContent: (text) => {
            if (stale()) return;
            setStream((current) => ({ ...current, contentChars: current.contentChars + text.length }));
          },
          onSlot: (index, state) => {
            if (stale()) return;
            setStream((current) => {
              const slots: StreamView["slots"] = [...current.slots] as StreamView["slots"];
              slots[index] = state;
              return { ...current, slots };
            });
          },
          onError: (message) => {
            if (stale()) return;
            setStream((current) => ({ ...current, status: "error", error: message }));
          },
          onProgress: (progress) => {
            if (stale()) return;
            setStream((current) => ({
              ...current,
              progress: progress.percent,
              reasoningChars: progress.reasoningChars,
              contentChars: progress.contentChars,
            }));
          },
        },
        controller.signal,
      );
      if (stale()) return false;
      // Jobs started while this stream was in flight belong to the old results.
      jobTokenRef.current += 1;
      researchJobRef.current += 1;
      docsJobRef.current += 1;
      researchRunningRef.current = false;
      docsRunningRef.current = false;
      setDocsRunning(false);
      setGenerated(result);
      setSelectedIdeaId(null);
      setResearch(null);
      setDocs(initialDocs(DOC_KEYS));
      setAgentsMd(null);
      setStream((current) => ({ ...current, status: "done", phaseLabel: "Three ideas ready", progress: 100 }));
      return true;
    } catch (error) {
      if (stale()) return false;
      if (controller.signal.aborted) {
        setStream((current) => ({ ...current, status: "idle", phaseLabel: "" }));
        return false;
      }
      const failure = toFailure(error);
      setStream((current) => ({ ...current, status: "error", error: failure.message }));
      return false;
    }
  }, [configure]);

  const cancelGenerate = useCallback(() => {
    generationJobRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setStream((current) => ({ ...current, status: "idle", phaseLabel: "" }));
  }, []);

  const selectIdea = useCallback((id: string | null) => {
    // Research and generated files belong to one idea — reset them when the pick changes,
    // and invalidate any in-flight job so a late response cannot land on the new pick.
    if (stateRef.current.selectedIdeaId !== id) {
      jobTokenRef.current += 1;
      researchJobRef.current += 1;
      docsJobRef.current += 1;
      researchRunningRef.current = false;
      docsRunningRef.current = false;
      setDocsRunning(false);
      setResearch(null);
      setDocs(initialDocs(DOC_KEYS));
      setAgentsMd(null);
    }
    setSelectedIdeaId(id);
  }, []);

  const runResearch = useCallback(async (): Promise<void> => {
    const snapshot = stateRef.current;
    if (!snapshot.generated || !snapshot.selectedIdeaId) return;
    const idea = snapshot.generated.ideas.find((entry) => entry.id === snapshot.selectedIdeaId);
    if (!idea) return;
    // Guard in memory (not from persisted state) so an interrupted run can always be retried.
    if (researchRunningRef.current) return;
    researchRunningRef.current = true;
    const job = ++researchJobRef.current;
    const token = jobTokenRef.current;
    const previous = snapshot.research;
    setResearch({
      status: "running",
      dossier: previous?.dossier ?? null,
      source: previous?.source ?? null,
      provider: previous?.provider ?? null,
      error: null,
    });
    try {
      const result = await researchIdea(
        idea,
        snapshot.generated.profile,
        snapshot.generated.engine,
        null,
      );
      if (jobTokenRef.current !== token || researchJobRef.current !== job) return;
      setResearch({
        status: "done",
        dossier: result.dossier,
        source: result.source,
        provider: result.provider,
        error: null,
      });
    } catch (error) {
      if (jobTokenRef.current !== token || researchJobRef.current !== job) return;
      const failure = toFailure(error);
      setResearch({
        status: "error",
        dossier: previous?.dossier ?? null,
        source: previous?.source ?? null,
        provider: previous?.provider ?? null,
        error: failure.message,
      });
    } finally {
      if (researchJobRef.current === job) researchRunningRef.current = false;
    }
  }, []);

  const runDocs = useCallback(async (keys: DocKey[]): Promise<void> => {
    if (docsRunningRef.current) return;
    const job = ++docsJobRef.current;
    const token = jobTokenRef.current;
    docsRunningRef.current = true;
    setDocsRunning(true);
    const completed: Partial<Record<DocKey, string>> = {};
    const snapshotAtStart = stateRef.current;
    const ideaAtStart =
      snapshotAtStart.generated?.ideas.find((entry) => entry.id === snapshotAtStart.selectedIdeaId) ??
      snapshotAtStart.generated?.ideas[0];
    const isStale = () => jobTokenRef.current !== token || docsJobRef.current !== job;
    try {
      for (const key of keys) {
        if (isStale()) break;
        const snapshot = stateRef.current;
        if (!snapshot.generated || !ideaAtStart) break;
        const idea = ideaAtStart;

        const contextDocs: Partial<Record<DocKey, string>> = { ...completed };
        for (const spec of DOC_PLAN) {
          const entry = snapshot.docs[spec.key];
          if (hasUsableDoc(entry) && contextDocs[spec.key] === undefined) {
            contextDocs[spec.key] = entry.content;
          }
        }

        setDocs((current) => ({ ...current, [key]: { ...current[key], status: "running", error: null } }));
        const startedAt = Date.now();
        try {
          const result = await generateDocDocument({
            key,
            idea,
            profile: snapshot.generated.profile,
            research: snapshot.research?.dossier ?? undefined,
            contextDocs,
            engine: snapshot.generated.engine,
            apiKey: null,
          });
          if (isStale()) break;
          completed[key] = result.content;
          setDocs((current) => ({
            ...current,
            [key]: {
              status: "done",
              content: result.content,
              source: result.source,
              error: null,
              elapsedMs: Date.now() - startedAt,
            },
          }));
        } catch (error) {
          if (isStale()) break;
          const failure = toFailure(error);
          setDocs((current) => ({
            ...current,
            [key]: {
              status: "error",
              // Keep the previous version visible when a regeneration fails.
              content: current[key]?.content ?? null,
              source: current[key]?.source ?? null,
              error: failure.message,
              elapsedMs: Date.now() - startedAt,
            },
          }));
        }
      }
    } finally {
      if (docsJobRef.current === job) {
        docsRunningRef.current = false;
        setDocsRunning(false);
      }
    }

    if (isStale()) return;
    const snapshot = stateRef.current;
    if (snapshot.generated && ideaAtStart) {
      const docsNow: Partial<Record<DocKey, string>> = {};
      for (const spec of DOC_PLAN) {
        const entry = snapshot.docs[spec.key];
        if (hasUsableDoc(entry)) docsNow[spec.key] = entry.content;
      }
      for (const [key, content] of Object.entries(completed) as [DocKey, string][]) {
        docsNow[key] = content;
      }
      setAgentsMd(buildAgentsMd(snapshot.generated, ideaAtStart, docsNow));
    }
  }, []);

  const runAllDocs = useCallback(async (): Promise<void> => {
    const keys = (docPlan.length > 0 ? docPlan : fallbackPlan()).map((spec) => spec.key);
    await runDocs(keys);
  }, [docPlan, runDocs]);

  const buildHandoff = useCallback(() => {
    const snapshot = stateRef.current;
    if (!snapshot.generated) return;
    const idea: ClientIdea | undefined =
      snapshot.generated.ideas.find((entry) => entry.id === snapshot.selectedIdeaId) ??
      snapshot.generated.ideas[0];
    if (!idea) return;
    const docsNow: Partial<Record<DocKey, string>> = {};
    for (const spec of DOC_PLAN) {
      const entry = snapshot.docs[spec.key];
      if (hasUsableDoc(entry)) docsNow[spec.key] = entry.content;
    }
    setAgentsMd(buildAgentsMd(snapshot.generated, idea, docsNow));
  }, []);

  const saveProject = useCallback((ideaId: string) => {
    const snapshot = stateRef.current.generated;
    if (!snapshot) return;
    const entry = createSavedProject(snapshot, ideaId);
    if (!entry) return;
    setSavedProjects((current) => {
      const next = [entry, ...current.filter((project) => project.id !== entry.id)];
      writeSavedProjects(next);
      return next;
    });
  }, []);

  const unsaveProject = useCallback((id: string) => {
    setSavedProjects((current) => {
      const next = current.filter((project) => project.id !== id);
      writeSavedProjects(next);
      return next;
    });
  }, []);

  const openSavedProject = useCallback(
    (id: string) => {
      const entry = savedProjects.find((project) => project.id === id);
      if (!entry) return;
      abortRef.current?.abort();
      abortRef.current = null;
      generationJobRef.current += 1;
      jobTokenRef.current += 1;
      researchJobRef.current += 1;
      docsJobRef.current += 1;
      researchRunningRef.current = false;
      docsRunningRef.current = false;
      setDocsRunning(false);
      setGenerated(entry.result);
      setSelectedIdeaId(entry.ideaId);
      setResearch(null);
      setDocs(initialDocs(DOC_KEYS));
      setAgentsMd(null);
      setStream(initialStream());
    },
    [savedProjects],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    generationJobRef.current += 1;
    jobTokenRef.current += 1;
    researchJobRef.current += 1;
    docsJobRef.current += 1;
    researchRunningRef.current = false;
    docsRunningRef.current = false;
    setDocsRunning(false);
    setConfigure(DEFAULT_CONFIGURE);
    setGenerated(null);
    setSelectedIdeaId(null);
    setResearch(null);
    setDocs(initialDocs(DOC_KEYS));
    setAgentsMd(null);
    setStream(initialStream());
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nothing to clear */
    }
  }, []);

  const selectedIdea = useMemo(
    () => generated?.ideas.find((idea) => idea.id === selectedIdeaId) ?? null,
    [generated, selectedIdeaId],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      configure,
      generated,
      selectedIdeaId,
      research,
      docs,
      agentsMd,
      docPlan,
      stream,
      docsRunning,
      updateConfigure,
      generate,
      cancelGenerate,
      selectIdea,
      runResearch,
      runDocs,
      runAllDocs,
      buildHandoff,
      selectedIdea,
      savedProjects,
      saveProject,
      unsaveProject,
      openSavedProject,
      reset,
    }),
    [
      configure,
      generated,
      selectedIdeaId,
      research,
      docs,
      agentsMd,
      docPlan,
      stream,
      docsRunning,
      savedProjects,
      updateConfigure,
      generate,
      cancelGenerate,
      selectIdea,
      runResearch,
      runDocs,
      runAllDocs,
      buildHandoff,
      selectedIdea,
      saveProject,
      unsaveProject,
      openSavedProject,
      reset,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (value === null) throw new Error("useApp must be used inside <AppProvider>");
  return value;
}
