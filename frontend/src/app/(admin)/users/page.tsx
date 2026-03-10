"use client";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/api";
import { toast } from "react-toastify";
import { MODULE_KEYS, moduleLabels, ModuleKey, normalizeModuleAccess } from "@/utils/moduleAccess";

type AppUser = {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "worker";
  customRole?: string;
  moduleAccess?: ModuleKey[];
  createdAt: string;
};

export default function UserManagementPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingUserId, setProcessingUserId] = useState<string>("");
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "worker" as "admin" | "worker",
    customRole: "",
    moduleAccess: ["dashboard", "work-orders", "invoices", "reports", "calendar"] as ModuleKey[],
  });
  const [creatingUser, setCreatingUser] = useState(false);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get("/users");
      setUsers(
        data.map((listedUser: AppUser) => ({
          ...listedUser,
          moduleAccess: normalizeModuleAccess(listedUser.role, listedUser.moduleAccess),
        })),
      );
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newUser.name.trim() || !newUser.email.trim() || !newUser.password.trim()) {
      toast.error("Name, email, and password are required");
      return;
    }

    setCreatingUser(true);
    try {
      const { data } = await api.post("/users", {
        name: newUser.name.trim(),
        email: newUser.email.trim(),
        password: newUser.password,
        role: newUser.role,
        customRole: newUser.customRole.trim(),
        moduleAccess: newUser.moduleAccess,
      });

      setUsers((prev) => [
        {
          ...data,
          moduleAccess: normalizeModuleAccess(data.role, data.moduleAccess),
        },
        ...prev,
      ]);
      setNewUser({
        name: "",
        email: "",
        password: "",
        role: "worker",
        customRole: "",
        moduleAccess: ["dashboard", "work-orders", "invoices", "reports", "calendar"],
      });
      toast.success("User created successfully");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create user");
    } finally {
      setCreatingUser(false);
    }
  };

  const updateUserRole = async (
    targetUserId: string,
    payload: { role?: "admin" | "worker"; customRole?: string },
  ) => {
    setProcessingUserId(targetUserId);
    try {
      const { data } = await api.patch(`/users/${targetUserId}/role`, payload);
      setUsers((prev) =>
        prev.map((currentUser) =>
          currentUser._id === targetUserId
            ? {
                ...currentUser,
                role: data.role,
                customRole: data.customRole,
                moduleAccess: normalizeModuleAccess(data.role, data.moduleAccess),
              }
            : currentUser,
        ),
      );
      toast.success("User updated");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update user");
    } finally {
      setProcessingUserId("");
    }
  };

  const updateRole = async (targetUserId: string, role: "admin" | "worker") => {
    await updateUserRole(targetUserId, { role });
  };

  const updateCustomRole = async (targetUserId: string, customRole: string) => {
    await updateUserRole(targetUserId, { customRole });
  };

  const updateModuleAccess = async (targetUserId: string, moduleAccess: ModuleKey[]) => {
    await updateUserRole(targetUserId, { moduleAccess } as any);
  };

  const toggleCreateModule = (moduleKey: ModuleKey) => {
    setNewUser((prev) => {
      const exists = prev.moduleAccess.includes(moduleKey);
      const next = exists
        ? prev.moduleAccess.filter((moduleItem) => moduleItem !== moduleKey)
        : [...prev.moduleAccess, moduleKey];
      return { ...prev, moduleAccess: next };
    });
  };

  const toggleUserModule = (listedUser: AppUser, moduleKey: ModuleKey) => {
    const current = listedUser.moduleAccess || normalizeModuleAccess(listedUser.role, listedUser.moduleAccess);
    const exists = current.includes(moduleKey);
    const next = exists
      ? current.filter((moduleItem) => moduleItem !== moduleKey)
      : [...current, moduleKey];
    updateModuleAccess(listedUser._id, next);
  };

  const deleteUser = async (targetUserId: string) => {
    const confirmed = window.confirm("Delete this user account?");
    if (!confirmed) return;

    setProcessingUserId(targetUserId);
    try {
      await api.delete(`/users/${targetUserId}`);
      setUsers((prev) => prev.filter((currentUser) => currentUser._id !== targetUserId));
      toast.success("User deleted");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete user");
    } finally {
      setProcessingUserId("");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
        User Management
      </h1>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
        <p className="text-gray-500">
          Logged in as: <span className="font-semibold text-gray-800 dark:text-white">{user?.name} ({user?.email})</span>
        </p>

        <div className="mt-6 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
          <h3 className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">Create New User</h3>
          <form onSubmit={createUser} className="grid grid-cols-1 gap-3 md:grid-cols-1">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
            <input
              type="text"
              placeholder="Full name"
              value={newUser.name}
              onChange={(e) => setNewUser((prev) => ({ ...prev, name: e.target.value }))}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
            <input
              type="email"
              placeholder="Email"
              value={newUser.email}
              onChange={(e) => setNewUser((prev) => ({ ...prev, email: e.target.value }))}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
            <input
              type="password"
              placeholder="Temporary password"
              value={newUser.password}
              onChange={(e) => setNewUser((prev) => ({ ...prev, password: e.target.value }))}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newUser.role}
                onChange={(e) => setNewUser((prev) => ({ ...prev, role: e.target.value as "admin" | "worker" }))}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                <option value="worker">worker</option>
                <option value="admin">admin</option>
              </select>
              <input
                type="text"
                placeholder="Custom role title"
                value={newUser.customRole}
                onChange={(e) => setNewUser((prev) => ({ ...prev, customRole: e.target.value }))}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <button
              type="submit"
              disabled={creatingUser}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
            >
              {creatingUser ? "Creating..." : "Create User"}
            </button>
            </div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
              {MODULE_KEYS.map((moduleKey) => (
                <label key={moduleKey} className="flex items-center gap-2 rounded-md border border-gray-200 px-2 py-2 text-xs dark:border-gray-700">
                  <input
                    type="checkbox"
                    checked={newUser.moduleAccess.includes(moduleKey)}
                    onChange={() => toggleCreateModule(moduleKey)}
                  />
                  <span>{moduleLabels[moduleKey]}</span>
                </label>
              ))}
            </div>
          </form>
        </div>

        <div className="mt-6 overflow-x-auto">
          {loading ? (
            <p className="py-6 text-sm text-gray-500">Loading users...</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="py-3 font-semibold">Name</th>
                  <th className="py-3 font-semibold">Email</th>
                  <th className="py-3 font-semibold">Role</th>
                  <th className="py-3 font-semibold">Custom Role</th>
                  <th className="py-3 font-semibold">Module Access</th>
                  <th className="py-3 font-semibold">Joined</th>
                  <th className="py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((listedUser) => (
                  <tr key={listedUser._id} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-3">{listedUser.name}</td>
                    <td>{listedUser.email}</td>
                    <td>
                      <select
                        value={listedUser.role}
                        disabled={processingUserId === listedUser._id}
                        onChange={(e) => updateRole(listedUser._id, e.target.value as "admin" | "worker")}
                        className="rounded-md border border-gray-300 px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-800"
                      >
                        <option value="admin">admin</option>
                        <option value="worker">worker</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        defaultValue={listedUser.customRole || ""}
                        placeholder="e.g. Supervisor"
                        disabled={processingUserId === listedUser._id}
                        onBlur={(e) => updateCustomRole(listedUser._id, e.target.value)}
                        className="w-44 rounded-md border border-gray-300 px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-800"
                      />
                    </td>
                    <td>
                      <div className="grid grid-cols-2 gap-1">
                        {MODULE_KEYS.map((moduleKey) => {
                          const selected = (listedUser.moduleAccess || []).includes(moduleKey);
                          return (
                            <label key={moduleKey} className="flex items-center gap-1 text-[11px] text-gray-600 dark:text-gray-300">
                              <input
                                type="checkbox"
                                checked={selected}
                                disabled={processingUserId === listedUser._id}
                                onChange={() => toggleUserModule(listedUser, moduleKey)}
                              />
                              {moduleLabels[moduleKey]}
                            </label>
                          );
                        })}
                      </div>
                    </td>
                    <td>{new Date(listedUser.createdAt).toLocaleDateString()}</td>
                    <td className="text-right">
                      <button
                        onClick={() => deleteUser(listedUser._id)}
                        disabled={processingUserId === listedUser._id}
                        className="text-red-500 hover:text-red-600 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
