import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import RequirementCard from "./RequirementCard";
import EvidenceMessage from "./EvidenceMessage";
import RiskRadar from "./RiskRadar";
import { computeRisk } from "@/lib/risk";
import { generateProjectBrief } from "@/lib/server-fns";

export default function FindingsView({ brief, updateBrief, briefId }) {
  const [selected, setSelected] = useState(null);
  const [generating, setGenerating] = useState(false);

  const requirements = brief.requirements ?? [];
  const risk = computeRisk(brief.client_message, requirements);

  function updateRequirement(id, patch) {
    const next = requirements.map((r) => (r.id === id ? { ...r, ...patch } : r));
    updateBrief({ requirements: next });
  }

  async function handleGenerate() {
    if (generating) return;
    setGenerating(true);
    try {
      const result = await generateProjectBrief({
        data: {
          message: brief.client_message,
          projectType: brief.project_type,
          requirements: requirements.map((r) => ({
            title: r.title,
            detail: r.detail,
            status: r.status,
            category: r.category,
          })),
        },
      });
      updateBrief({
        brief: result.brief,
        deliverables: result.deliverables,
        questions: result.questions,
        status: "review",
      });
      toast.success("Brief generated");
    } catch {
      toast.error("Could not generate the brief");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">Findings</p>
          <h1 className="mt-1 font-heading text-xl font-semibold tracking-[-0.02em]">
            {brief.summary || "Requirements"}
          </h1>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground transition-shadow disabled:opacity-60 hover:shadow-[0_0_40px_-10px_hsl(var(--primary))]"
        >
          {generating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Generate brief
            </>
          )}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)]">
        <div className="space-y-3">
          <div className="grid gap-2 md:grid-cols-2">
            {requirements.map((req) => (
              <RequirementCard
                key={req.id}
                requirement={req}
                selected={selected === req.id}
                onSelect={setSelected}
                onUpdate={(patch) => updateRequirement(req.id, patch)}
              />
            ))}
          </div>

          {requirements.length === 0 && (
            <div className="glass rounded-2xl px-4 py-10 text-center">
              <p className="text-[13px] text-muted-foreground">No requirements extracted yet.</p>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <RiskRadar risk={risk} />
          {brief.client_message && (
            <EvidenceMessage
              message={brief.client_message}
              requirements={requirements}
              selectedId={selected}
              onClear={() => setSelected(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
