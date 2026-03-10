const MODULE_KEYS = [
  "dashboard",
  "work-orders",
  "invoices",
  "reports",
  "users",
  "calendar",
];

const defaultModulesByRole = {
  admin: [...MODULE_KEYS],
  worker: ["dashboard", "work-orders", "invoices", "reports", "calendar"],
};

const getDefaultModulesByRole = (role = "worker") => {
  if (role === "admin") return [...defaultModulesByRole.admin];
  return [...defaultModulesByRole.worker];
};

const sanitizeModules = (modules, role = "worker") => {
  if (!Array.isArray(modules) || modules.length === 0) {
    return getDefaultModulesByRole(role);
  }

  const uniqueValid = [...new Set(modules)].filter((key) =>
    MODULE_KEYS.includes(key),
  );
  if (uniqueValid.length === 0) {
    return getDefaultModulesByRole(role);
  }

  return uniqueValid;
};

module.exports = {
  MODULE_KEYS,
  getDefaultModulesByRole,
  sanitizeModules,
};
