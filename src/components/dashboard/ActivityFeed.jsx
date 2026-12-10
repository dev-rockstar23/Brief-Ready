import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, CheckCircle2, AlertTriangle, Clock, TrendingUp } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

function getActivityIcon(type) {
  switch (type) {
    case "created":
      return FileText;
    case "approved":
      return CheckCircle2;
    case "risk_detected":
      return AlertTriangle;
    case "in_review":
      return Clock;
    default:
      return TrendingUp;
  }
}

function getActivityColor(type) {
  switch (type) {
    case "created":
      return "text-blue-500";
    case "approved":
      return "text-green-500";
    case "risk_detected":
      return "text-orange-500";
    case "in_review":
      return "text-yellow-500";
    default:
      return "text-muted-foreground";
  }
}

export function ActivityFeed({ briefs, limit = 10 }) {
  const activities = useMemo(() => {
    if (!briefs || briefs.length === 0) return [];

    // Generate activity items from briefs
    const items = [];

    briefs.forEach((brief) => {
      const createdAt = brief.createdAt || new Date().toISOString();
      const updatedAt = brief.updatedAt || createdAt;

      // Created activity
      items.push({
        id: `${brief.id}-created`,
        type: "created",
        briefId: brief.id,
        briefTitle: brief.title || "Untitled Brief",
        projectType: brief.projectType,
        timestamp: createdAt,
        message: "Brief created",
      });

      // Status change activities
      if (brief.status === "approved") {
        items.push({
          id: `${brief.id}-approved`,
          type: "approved",
          briefId: brief.id,
          briefTitle: brief.title || "Untitled Brief",
          projectType: brief.projectType,
          timestamp: updatedAt,
          message: "Brief approved",
        });
      } else if (brief.status === "review") {
        items.push({
          id: `${brief.id}-review`,
          type: "in_review",
          briefId: brief.id,
          briefTitle: brief.title || "Untitled Brief",
          projectType: brief.projectType,
          timestamp: updatedAt,
          message: "Moved to review",
        });
      }

      // Risk detection
      if (brief.risks && brief.risks.length > 0) {
        items.push({
          id: `${brief.id}-risk`,
          type: "risk_detected",
          briefId: brief.id,
          briefTitle: brief.title || "Untitled Brief",
          projectType: brief.projectType,
          timestamp: updatedAt,
          message: `${brief.risks.length} ${brief.risks.length === 1 ? "risk" : "risks"} detected`,
        });
      }
    });

    // Sort by timestamp (most recent first) and limit
    return items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);
  }, [briefs, limit]);

  if (activities.length === 0) {
    return null;
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
        <CardDescription>Latest updates across all briefs</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities.map((activity) => {
            const Icon = getActivityIcon(activity.type);
            const iconColor = getActivityColor(activity.type);
            const timeAgo = formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true });

            return (
              <Link
                key={activity.id}
                to="/briefs/$briefId/brief"
                params={{ briefId: activity.briefId }}
                className="group flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.02] p-3 transition-colors hover:border-white/10 hover:bg-white/[0.04]"
              >
                <div className={`mt-0.5 rounded-lg bg-white/5 p-2 ${iconColor}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground group-hover:text-primary">
                    {activity.briefTitle}
                  </p>
                  <p className="text-xs text-muted-foreground">{activity.message}</p>
                  {activity.projectType && (
                    <Badge variant="secondary" className="mt-1 text-[10px]">
                      {activity.projectType}
                    </Badge>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs text-muted-foreground">{timeAgo}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
