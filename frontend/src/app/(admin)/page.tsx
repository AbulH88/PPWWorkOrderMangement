"use client";
import { WorkOrderMetrics } from "@/components/work-orders/WorkOrderMetrics";
import WorkOrderTable from "@/components/work-orders/WorkOrderTable";
import React from "react";

export default function Home() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
        Dashboard Overview
      </h1>
      
      {/* Real-time stats */}
      <WorkOrderMetrics />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">
          Recent Work Orders
        </h2>
        <WorkOrderTable />
      </div>
    </div>
  );
}
