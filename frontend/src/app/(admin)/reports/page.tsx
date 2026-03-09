"use client";
import React, { useEffect, useState } from "react";
import api from "@/utils/api";
import { toast } from "react-toastify";

export default function ReportsPage() {
  const [data, setData] = useState<any[]>([]);
  const [reports, setReports] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ client: 0, parts: 0, worker: 0, revenue: 0 });
  const [exporting, setExporting] = useState(false);
  
  const [filters, setFilters] = useState({
    clientName: "",
    startDate: "",
    endDate: ""
  });

  useEffect(() => {
    fetchData();
    fetchReports();
  }, []);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => {
    setLoading(true);
    fetchData();
    fetchReports();
  };

  const resetFilters = () => {
    setFilters({ clientName: "", startDate: "", endDate: "" });
    setLoading(true);
    const params = new URLSearchParams();
    api.get("/work-orders").then(({ data }) => {
      setData(data);
      updateTotals(data);
    });
    api.get("/work-orders/reports/financials").then(({ data }) => {
      setReports(data);
      setLoading(false);
    });
  };

  const updateTotals = (data: any[]) => {
    const t = data.reduce((acc: any, curr: any) => ({
      client: acc.client + (curr.paymentInfo?.clientPayment || 0),
      parts: acc.parts + (curr.paymentInfo?.partsPrice || 0),
      worker: acc.worker + (curr.paymentInfo?.workerPayment || 0),
      revenue: acc.revenue + (curr.paymentInfo?.revenue || 0),
    }), { client: 0, parts: 0, worker: 0, revenue: 0 });
    setTotals(t);
  };

  const fetchData = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.clientName) params.append("clientName", filters.clientName);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);

      const { data } = await api.get(`/work-orders?${params.toString()}`);
      setData(data);
      updateTotals(data);
    } catch (error) {
      toast.error("Failed to load report data");
    } finally {
      setLoading(false);
    }
  };

  const fetchReports = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.clientName) params.append("clientName", filters.clientName);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);

      const { data } = await api.get(`/work-orders/reports/financials?${params.toString()}`);
      setReports(data);
    } catch (error) {
      console.error("Failed to load financial reports");
    }
  };

  const exportToExcel = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (filters.clientName) params.append("clientName", filters.clientName);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);

      const response = await api.get(`/work-orders/export/excel?${params.toString()}`, {
        responseType: "blob"
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Work_Order_Report_${new Date().getTime()}.xlsx`);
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
      const params = new URLSearchParams();
      if (filters.clientName) params.append("clientName", filters.clientName);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);

      const response = await api.get(`/work-orders/export/pdf?${params.toString()}`, {
        responseType: "blob"
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Work_Order_Report_${new Date().getTime()}.pdf`);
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

  if (loading && data.length === 0) return <div className="p-10 text-center">Loading reports...</div>;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Financial Reports</h1>
        <div className="flex flex-wrap gap-3">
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

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-white/[0.05] dark:bg-white/[0.03]">
        <h3 className="mb-4 text-lg font-semibold">Custom Filters</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-500 uppercase">Client Name</label>
            <input
              type="text"
              name="clientName"
              value={filters.clientName}
              onChange={handleFilterChange}
              placeholder="Search client..."
              className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-500 uppercase">Start Date</label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-500 uppercase">End Date</label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={applyFilters}
              className="flex-1 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
            >
              Apply
            </button>
            <button
              onClick={resetFilters}
              className="rounded-lg bg-gray-100 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Client Payments</p>
          <p className="mt-2 text-2xl font-bold text-gray-800 dark:text-white">${totals.client.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Parts Price</p>
          <p className="mt-2 text-2xl font-bold text-red-600">${totals.parts.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Worker Payments</p>
          <p className="mt-2 text-2xl font-bold text-orange-600">${totals.worker.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
          <p className="text-sm text-gray-500 dark:text-gray-400">Net Revenue</p>
          <p className="mt-2 text-2xl font-bold text-green-600">${totals.revenue.toFixed(2)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
        <h3 className="mb-2 text-lg font-semibold">Detailed View</h3>
        <p className="mb-4 text-sm text-gray-500">Showing {data.length} results based on filters</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700">
                <th className="py-3 font-semibold">Order #</th>
                <th className="py-3 font-semibold">Client</th>
                <th className="py-3 font-semibold">Date</th>
                <th className="py-3 font-semibold">Status</th>
                <th className="py-3 font-semibold text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {data.length > 0 ? (
                data.map((order) => (
                  <tr key={order._id} className="border-b dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                    <td className="py-3">{order.orderNumber}</td>
                    <td>{order.clientName}</td>
                    <td>{new Date(order.preferredDate).toLocaleDateString()}</td>
                    <td>
                      <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                        order.status === "Completed" ? "bg-green-100 text-green-700" :
                        order.status === "Ongoing" ? "bg-blue-100 text-blue-700" :
                        "bg-gray-100 text-gray-700"
                      }`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="text-right font-medium">${order.paymentInfo?.revenue?.toFixed(2) || "0.00"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-500">No data found matching your filters</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
