"use client";
import React from "react";
import { useAuth } from "@/context/AuthContext";

export default function UserManagementPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
        User Management
      </h1>
      
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6 text-center">
        <p className="text-gray-500">
          Logged in as: <span className="font-semibold text-gray-800 dark:text-white">{user?.name} ({user?.email})</span>
        </p>
        <p className="mt-4 text-sm text-gray-400">
          User administration features coming soon.
        </p>
      </div>
    </div>
  );
}
