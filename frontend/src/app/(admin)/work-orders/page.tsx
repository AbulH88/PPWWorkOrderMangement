import React from "react";
import WorkOrderTable from "@/components/work-orders/WorkOrderTable";
import Link from "next/link";

export default function WorkOrdersPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
          Work Orders
        </h1>
        <Link
          href="/work-orders/create"
          className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
        >
          Create Work Order
        </Link>
      </div>

      <WorkOrderTable />
    </div>
  );
}
