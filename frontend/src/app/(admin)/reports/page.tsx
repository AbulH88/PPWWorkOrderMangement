"use client";
import React, { useEffect, useState } from "react";
import api from "@/utils/api";
import * as XLSX from "xlsx";
import { toast } from "react-toastify";

export default function ReportsPage() {
  const [data, setData] = useState<any[]>([]);
  const [reports, setReports] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ client: 0, parts: 0, worker: 0, revenue: 0 });
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchData();
    fetchReports();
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

  const fetchReports = async () => {
    try {
      const { data } = await api.get("/work-orders/reports/financials");
      setReports(data);
    } catch (error) {
      console.error("Failed to load financial reports");
    }
  };

  const exportToExcel = async () => {
    setExporting(true);
    try {
      const response = await api.get("/work-orders/export/excel", {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Work_Order_Report_${new Date().getTime()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Excel report downloaded successfully");
    } catch (error) {
      toast.error("Failed to export Excel report");
    } finally {
      setExporting(false);
    }
  };

  const exportToPDF = async () => {
    setExporting(true);
    try {
      const response = await api.get("/work-orders/export/pdf", {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Work_Order_Report_${new Date().getTime()}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("PDF report downloaded successfully");
    } catch (error) {
      toast.error("Failed to export PDF report");
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <div className="p-10">Loading report...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Financial Reports</h1>
        <div className="flex gap-3">
          <button 
            onClick={exportToPDF}
            disabled={exporting}
            className="rounded-lg bg-red-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50"
          >
            {exporting ? "Exporting..." : "Export to PDF"}
          </button>
          <button 
            onClick={exportToExcel}
            disabled={exporting}
            className="rounded-lg bg-green-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-600 disabled:opacity-50"
          >
            {exporting ? "Exporting..." : "Export to Excel"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Client Payments" value={totals.client} color="blue" />
        <SummaryCard label="Total Parts Price" value={totals.parts} color="red" />
        <SummaryCard label="Total Worker Payments" value={totals.worker} color="orange" />
        <SummaryCard label="Net Revenue" value={totals.revenue} color="green" />
      </div>

      {reports && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h3 className="mb-4 text-lg font-semibold">Orders by Status</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Created</span>
                <span className="font-medium">{reports.byStatus?.created || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Ongoing</span>
                <span className="font-medium">{reports.byStatus?.ongoing || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Completed</span>
                <span className="font-medium text-green-600">{reports.byStatus?.completed || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Cancelled</span>
                <span className="font-medium text-red-600">{reports.byStatus?.cancelled || 0}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h3 className="mb-4 text-lg font-semibold">Summary Totals</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Total Orders</span>
                <span className="font-medium">{reports.summary?.totalOrders || 0}</span>
              </div>
              <div className="flex justify-between text-blue-600">
                <span className="text-sm">Client Payments</span>
                <span className="font-medium">${reports.summary?.totalClientPayment?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="flex justify-between text-orange-600">
                <span className="text-sm">Worker Payments</span>
                <span className="font-medium">${reports.summary?.totalWorkerPayment?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="flex justify-between text-red-600">
                <span className="text-sm">Parts Price</span>
                <span className="font-medium">${reports.summary?.totalPartsPrice?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-green-600">
                <span className="text-sm font-semibold">Net Revenue</span>
                <span className="font-bold">${reports.summary?.totalRevenue?.toFixed(2) || '0.00'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
        <h3 className="mb-4 text-lg font-semibold">Recent Work Orders</h3>
        <p className="text-sm text-gray-500 italic mb-4">Total processed orders: {data.length}</p>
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
