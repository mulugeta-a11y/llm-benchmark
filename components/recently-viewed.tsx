"use client";

import Link from "next/link";
import { History } from "lucide-react";
import { useRecentlyViewed } from "@/hooks/use-recently-viewed";
import { getModel } from "@/lib/data";
import { Badge } from "@/components/ui/badge";

export function RecentlyViewed() {
  const { recent, hydrated } = useRecentlyViewed();
  if (!hydrated || recent.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        <History className="h-3.5 w-3.5" /> Recently viewed:
      </span>
      {recent.map((id) => {
        const m = getModel(id);
        if (!m) return null;
        return (
          <Link key={id} href={`/models/${id}`}>
            <Badge variant="outline" className="hover:bg-accent">
              {m.name}
            </Badge>
          </Link>
        );
      })}
    </div>
  );
}
