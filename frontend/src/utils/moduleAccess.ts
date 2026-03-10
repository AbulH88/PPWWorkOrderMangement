export const MODULE_KEYS = [
  "dashboard",
  "work-orders",
  "invoices",
  "reports",
  "users",
  "calendar",
] as const;

export type ModuleKey = (typeof MODULE_KEYS)[number];

export const moduleLabels: Record<ModuleKey, string> = {
  dashboard: "Dashboard",
  "work-orders": "Work Orders",
  invoices: "Invoices",
  reports: "Reports",
  users: "User Management",
  calendar: "Calendar",
};

export const getDefaultModulesByRole = (role?: string): ModuleKey[] => {
  if (role === "admin") return [...MODULE_KEYS];
  return ["dashboard", "work-orders", "invoices", "reports", "calendar"];
};

export const normalizeModuleAccess = (role: string, moduleAccess?: string[]): ModuleKey[] => {
  if (!Array.isArray(moduleAccess) || moduleAccess.length === 0) {
    return getDefaultModulesByRole(role);
  }

  const valid = moduleAccess.filter((moduleKey): moduleKey is ModuleKey =>
    MODULE_KEYS.includes(moduleKey as ModuleKey),
  );

  if (valid.length === 0) return getDefaultModulesByRole(role);
  return [...new Set(valid)];
};

export const hasModuleAccess = (
  role: string,
  moduleAccess: string[] | undefined,
  moduleKey: ModuleKey,
) => {
  const normalized = normalizeModuleAccess(role, moduleAccess);
  return normalized.includes(moduleKey);
};
