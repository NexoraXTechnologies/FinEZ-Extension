import {
  Scale,
  ShieldAlert,
  BarChart3
} from "lucide-react";

export const NAVIGATION_MODULES = [
  {
    group: "Financial Intelligence",
    items: [
      {
        id: "reconciliation",
        label: "3-Way Matching Hub",
        shortLabel: "3-Way Match",
        icon: Scale,
        tag: "PRO",
        category: "Financial Intelligence",
        description: "Automated real-time cross-verification across PO ➔ GRN ➔ Purchase Invoice"
      },
      {
        id: "vendorRisk",
        label: "Vendor Risk Radar",
        shortLabel: "Vendor Risk",
        icon: ShieldAlert,
        tag: "AUDIT",
        category: "Financial Intelligence",
        description: "Supplier delivery reliability, overbilling history, and audit compliance scorecards"
      },
      {
        id: "analytics",
        label: "Health & Telemetry Matrix",
        shortLabel: "Analytics",
        icon: BarChart3,
        tag: "TELEMETRY",
        category: "Financial Intelligence",
        description: "Visual charts, real-time KPI distributions, and compute observability"
      }
    ]
  }
];
