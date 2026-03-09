import React from "react";
import WorkOrderForm from "@/components/work-orders/WorkOrderForm";

export default function CreateWorkOrderPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
        Create Work Order
      </h1>
      <WorkOrderForm />
    </div>
  );
}
