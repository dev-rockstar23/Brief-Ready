import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/roles";
import { toast } from "sonner";
import AppShell from "@/components/shell/AppShell";
import TemplateCard from "@/components/templates/TemplateCard";
import TemplateEditor from "@/components/templates/TemplateEditor";
import { emptyTemplate, listTemplates, removeTemplate, saveTemplate } from "@/lib/templates";
import { PROJECT_TYPES } from "@/lib/projectTypes";

export const Route = createFileRoute("/_authed/templatex")({
  head: () => ({
    meta: [
      { title: "Client templates — BriefReady" },
      { name: "description", content: "Reusable intake structures per project type, ready to send before kickoff." },
    ],
  }),
  beforeLoad: requireAdmin,
  component: TemplatesPage,
});

function TemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    let alive = true;
    listTemplates()
      .then((rows) => alive && setTemplates(rows))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  async function handleSave(template) {
    try {
      const saved = await saveTemplate(template);
      setTemplates((current) =>
        template.id ? current.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...current],
      );
      setEditing(null);
      toast.success("Template saved");
    } catch {
      toast.error("Could not save the template");
    }
  }

  async function handleDelete(id) {
    try {
      await removeTemplate(id);
      setTemplates((current) => current.filter((item) => item.id !== id));
      if (editing?.id === id) setEditing(null);
      toast.success("Template deleted");
    } catch {
      toast.error("Could not delete the template");
    }
  }

  const groups = PROJECT_TYPES.map((type) => ({
    type,
    items: templates.filter((template) => template.project_type === type.value),
  })).filter((group) => group.items.length);

  return (
    <AppShell
      eyebrow="Reusable"
      title="Client templates"
      description="Save the questions you always ask for a given project type, then send them before the kickoff call."
      actions={
        !editing && (
          <button
            type="button"
            onClick={() => setEditing(emptyTemplate())}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground transition-shadow duration-200 hover:shadow-[0_0_40px_-10px_hsl(var(--primary))]"
          >
            <Plus className="h-3.5 w-3.5" />
            New template
          </button>
        )
      }
    >
      {editing && (
        <div className="mb-5">
          <TemplateEditor
            key={editing.id ?? "new"}
            initial={editing}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <div key={key} className="glass h-[220px] animate-pulse rounded-2xl opacity-60" />
          ))}
        </div>
      ) : templates.length === 0 && !editing ? (
        <div className="rounded-3xl border border-dashed border-white/[0.14] bg-white/[0.02] px-6 py-16 text-center backdrop-blur-xl">
          <p className="font-heading text-lg font-medium">No templates yet</p>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            Start from a suggested set of questions for the project type you take on most, then make it yours.
          </p>
          <button
            type="button"
            onClick={() => setEditing(emptyTemplate())}
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-[12.5px] transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Plus className="h-3.5 w-3.5" />
            Create your first template
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.type.value}>
              <div className="flex items-baseline justify-between">
                <h2 className="font-heading text-[15px] font-medium">{group.type.label}</h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/25">
                  {group.items.length} template{group.items.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((template) => (
                  <TemplateCard
                    key={template.id}
                    template={template}
                    onEdit={(item) => setEditing(item)}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </AppShell>
  );
}