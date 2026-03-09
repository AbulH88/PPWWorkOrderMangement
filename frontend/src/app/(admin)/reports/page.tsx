"use client";
import React, { useEffect, useState } from "react";
import api from "@/utils/api";
import * as XLSX from "xlsx";
import { toast } from "react-toastify";

export default function ReportsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ client: 0, parts: 0, worker: 0, revenue: 0 });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data } = await api.get("/work-orders");
      setData(data);
      
      const t = data.reduce((acc: any, curr: any) => ({
        client: acc.client + (curr.paymentInfo.clientPayment || 0),
        parts: acc.parts + (curr.paymentInfo.partsPrice || 0),
        worker: acc.worker + (curr.paymentInfo.workerPayment || 0),
        revenue: acc.revenue + (curr.paymentInfo.revenue || 0),
      }), { client: 0, parts: 0, worker: 0, revenue: 0 });
      
      setTotals(t);
    } catch (error) {
      toast.error("Failed to load report data");
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(order => ({
      "Order #": order.orderNumber,
      "Client": order.clientName,
      "Work Type": order.workType,
      "Status": order.status,
      "Client Payment": order.paymentInfo.clientPayment,
      "Parts Price": order.paymentInfo.partsPrice,
      "Worker Payment": order.paymentInfo.workerPayment,
      "Revenue": order.paymentInfo.revenue,
      "Date": new Date(order.createdAt).toLocaleDateString()
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Work Orders");
    XLSX.writeFile(wb, "Work_Order_Report.xlsx");
  };

  if (loading) return <div className="p-10">Loading report...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Financial Reports</h1>
        <button 
          onClick={exportToExcel}
          className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
        >
          Export to Excel
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Client Payments" value={totals.client} color="blue" />
        <SummaryCard label="Total Parts Price" value={totals.parts} color="red" />
        <SummaryCard label="Total Worker Payments" value={totals.worker} color="orange" />
        <SummaryCard label="Net Revenue" value={totals.revenue} color="green" />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
        <h3 className="mb-4 text-lg font-semibold">Payment Trends</h3>
        <p className="text-sm text-gray-500 italic">Total processed orders: {data.length}</p>
        {/* Table for quick review */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700">
                <th className="py-2">Order #</th>
                <th>Client</th>
                <th>Revenue</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 5).map((order) => (
                <tr key={order._id} className="border-b dark:border-gray-800">
                  <td className="py-2">{order.orderNumber}</td>
                  <td>{order.clientName}</td>
                  <td className="text-green-600 font-medium">${order.paymentInfo.revenue}</td>
                  <td>{order.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.length > 5 && <p className="mt-2 text-xs text-gray-400">Showing last 5 of {data.length} orders.</p>}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: any = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-900/20",
    red: "bg-red-50 text-red-600 dark:bg-red-900/20",
    orange: "bg-orange-50 text-orange-600 dark:bg-orange-900/20",
    green: "bg-green-50 text-green-600 dark:bg-green-900/20",
  };
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <h4 className={`mt-2 text-xl font-bold ${colors[color].split(' ')[1]}`}>
        ${value.toFixed(2)}
      </h4>
    </div>
  );
}
