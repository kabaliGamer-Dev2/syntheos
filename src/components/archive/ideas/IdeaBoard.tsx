import IdeaSheet, { type Genre } from "./IdeaSheet";
import type { ClientIdea } from "@/lib/types";

const GENRES: Genre[] = ["dossier", "ledger", "build"];

/** The ledger spread: three equal genres, no top pick. */
export default function IdeaBoard({
  ideas,
  selectedIdeaId,
  onPlacemark,
}: {
  ideas: ClientIdea[];
  selectedIdeaId: string | null;
  onPlacemark: (id: string) => void;
}) {
  return (
    <div className="if-ideaboard if-genreboard">
      {ideas.map((idea, index) => (
        <IdeaSheet
          key={idea.id}
          idea={idea}
          rank={index + 1}
          genre={GENRES[index % GENRES.length]}
          placed={selectedIdeaId === idea.id}
          onPlacemark={onPlacemark}
        />
      ))}
    </div>
  );
}
