import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, FileCode2, FileJson2, FileText, ShieldCheck } from "lucide-react";
import { useBrief } from "@/lib/briefContext";
import { toast } from "sonner";
import BriefEditor from "@/components/workspace/BriefEditor";
import DeliverableList from "@/components/workspace/DeliverableList";
import QuestionList from "@/components/workspace/QuestionList";
import CodeCopyBlock from "@/components/ui/CodeCopyBlock";
import { briefToMarkdown, briefToJson, briefToText } from "@/lib/briefMarkdown";
import { readPrefs } from "@/lib/prefs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/_authed/briefs/$briefId/brief")({
  ssr: false,
  component: BriefPage,
});

function BriefPage() {
  const { brief, updateBrief } = useBrief();
  const [format, setFormat] = useState("markdown");
  const [previewFormat, setPreviewFormat] = useState("markdown");

  useEffect(() => {
    setFormat(readPrefs().exportFormat);
  }, []);

  const doc = brief.brief;

  const previewCode = previewFormat === "json"
    ? briefToJson(brief)
    : previewFormat === "text"
      ? briefToText(brief)
      : briefToMarkdown(brief);

  const previewFilename = previewFormat === "json" ? "brief.json" : previewFormat === "text" ? "brief.txt" : "brief.md";
  const previewLang = previewFormat === "json" ? "json" : "js";

  if (!doc) {
    return (
      <div className="glass mx-auto max-w-md rounded-3xl p-8 text-center">
        <h1 className="font-heading text-xl font-semibold">No brief yet</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Review the findings first, then approve them to generate the scope document.
        </p>
        <Link
          to="/briefs/$briefId"
          params={{ briefId: brief.id }}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground transition-shadow hover:shadow-[0_0_40px_-10px_hsl(var(--primary))]"
        >
          Back to findings
        </Link>
      </div>
    );
  }

  async function copyAsMarkdown() {
    try {
      await navigator.clipboard.writeText(briefToMarkdown(brief));
      toast.success("Copied as Markdown");
    } catch {
      toast.error("Could not copy to the clipboard");
    }
  }

  async function copyAsJson() {
    try {
      await navigator.clipboard.writeText(briefToJson(brief));
      toast.success("Copied as JSON");
    } catch {
      toast.error("Could not copy to the clipboard");
    }
  }

  async function copyAsPlainText() {
    try {
      await navigator.clipboard.writeText(briefToText(brief));
      toast.success("Copied as Plain Text");
    } catch {
      toast.error("Could not copy to the clipboard");
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">Approved scope</p>
          <h1 className="mt-1.5 font-heading text-2xl font-semibold tracking-[-0.03em]">Project brief</h1>
          <p className="mt-1 text-[12px] text-muted-foreground">Edit anything inline. Changes save as you type.</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-[12.5px] transition-all hover:border-primary/40 hover:text-primary"
            >
              Copy brief
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={copyAsMarkdown} className="cursor-pointer">
              <FileCode2 className="h-4 w-4" />
              <span>Copy as Markdown</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={copyAsJson} className="cursor-pointer">
              <FileJson2 className="h-4 w-4" />
              <span>Copy as JSON</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={copyAsPlainText} className="cursor-pointer">
              <FileText className="h-4 w-4" />
              <span>Copy as Plain Text</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <BriefEditor doc={doc} onChange={(next) => updateBrief({ brief: next })} />

        <div className="space-y-3">
          <DeliverableList items={brief.deliverables ?? []} onChange={(items) => updateBrief({ deliverables: items })} />
          <QuestionList items={brief.questions ?? []} onChange={(items) => updateBrief({ questions: items })} />

          <div className="glass-soft flex items-start gap-2.5 rounded-2xl p-4">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              Every confirmed requirement in this brief traces back to a verbatim quote from the client message.
            </p>
          </div>
        </div>
      </div>

      {/* ── Export Preview ── */}
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">Export Preview</p>
          <div className="flex gap-1">
            {[["markdown", "MD"], ["json", "JSON"], ["text", "TXT"]].map(([fmt, label]) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setPreviewFormat(fmt)}
                className={`rounded-full px-3 py-1 text-[11px] font-mono transition-colors ${
                  previewFormat === fmt
                    ? "bg-primary/20 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <CodeCopyBlock
          code={previewCode}
          language={previewLang}
          filename={previewFilename}
        />
      </div>
    </div>
  );
}