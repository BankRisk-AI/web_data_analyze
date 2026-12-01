import {
  Bell, BarChart3, Building2, Brain, Cpu, Files, Grid3x3, History, Landmark,
  ScatterChart, ScrollText, Upload, Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  group: string;
  adminOnly?: boolean;
  /** Match the exact path only (avoids /alerts matching /alerts/heatmap). */
  end?: boolean;
}

export const navItems: NavItem[] = [
  { label: "Banks", path: "/banks", icon: Landmark, group: "Overview" },
  { label: "Moldova (BNM)", path: "/bnm", icon: Building2,
    group: "Overview" },
  { label: "Alerts", path: "/alerts", icon: Bell, group: "Overview",
    end: true },
  { label: "Heatmap", path: "/alerts/heatmap", icon: Grid3x3,
    group: "Overview" },
  { label: "Public data", path: "/public", icon: BarChart3,
    group: "Analysis" },
  { label: "Cross-section", path: "/cross-section", icon: ScatterChart,
    group: "Analysis" },
  { label: "Historical data", path: "/system", icon: History,
    group: "Analysis" },
  { label: "Models", path: "/models", icon: Brain, group: "Models" },
  { label: "Upload", path: "/upload", icon: Upload, group: "Data",
    adminOnly: true },
  { label: "Imports", path: "/imports", icon: Files, group: "Data",
    adminOnly: true },
  { label: "Processing", path: "/processing", icon: Cpu, group: "Data",
    adminOnly: true },
  { label: "Users", path: "/admin/users", icon: Users,
    group: "Administration", adminOnly: true },
  { label: "Audit log", path: "/admin/audit", icon: ScrollText,
    group: "Administration", adminOnly: true },
  { label: "ML administration", path: "/admin/ml", icon: Brain,
    group: "Administration", adminOnly: true },
];

export function visibleGroups(showAdmin: boolean) {
  const groups = new Map<string, NavItem[]>();
  for (const item of navItems) {
    if (item.adminOnly && !showAdmin) continue;
    groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  }
  return [...groups.entries()];
}
