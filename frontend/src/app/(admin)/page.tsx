"use client";
import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ApexOptions } from "apexcharts";
import { WorkOrderMetrics } from "@/components/work-orders/WorkOrderMetrics";
import api from "@/utils/api";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

type WorkOrder = {
  _id: string;
  clientName: string;
  status: "Created" | "Ongoing" | "Completed" | "Cancelled";
  preferredDate?: string;
  createdAt?: string;
  paymentInfo?: {
    revenue?: number;
  };
};

export default function Home() {
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const { data } = await api.get("/work-orders");
        setOrders(data || []);
      } catch (error) {
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { Created: 0, Ongoing: 0, Completed: 0, Cancelled: 0 };
    orders.forEach((order) => {
      if (counts[order.status] !== undefined) {
        counts[order.status] += 1;
      }
    });
    return counts;
  }, [orders]);

  const monthlyRevenue = useMemo(() => {
    const monthMap: Record<string, number> = {};

    orders.forEach((order) => {
      const dateSource = order.preferredDate || order.createdAt;
      if (!dateSource) return;
      const date = new Date(dateSource);
      if (Number.isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      monthMap[key] = (monthMap[key] || 0) + (order.paymentInfo?.revenue || 0);
    });

    const sorted = Object.entries(monthMap)
      .sort((first, second) => first[0].localeCompare(second[0]))
      .slice(-6);

    return {
      categories: sorted.map(([key]) => {
        const [year, month] = key.split("-");
        return new Date(Number(year), Number(month) - 1, 1).toLocaleString("en-US", {
          month: "short",
          year: "2-digit",
        });
      }),
      values: sorted.map(([, value]) => Number(value.toFixed(2))),
    };
  }, [orders]);

  const topClients = useMemo(() => {
    const revenueByClient: Record<string, number> = {};

    orders.forEach((order) => {
      const client = order.clientName || "Unknown";
      revenueByClient[client] = (revenueByClient[client] || 0) + (order.paymentInfo?.revenue || 0);
    });

    return Object.entries(revenueByClient)
      .sort((first, second) => second[1] - first[1])
      .slice(0, 5);
  }, [orders]);

  const insight = useMemo(() => {
    const total = orders.length;
    const completed = statusCounts.Completed;
    const totalRevenue = orders.reduce((sum, order) => sum + (order.paymentInfo?.revenue || 0), 0);

    return {
      completionRate: total > 0 ? ((completed / total) * 100).toFixed(1) : "0.0",
      averageRevenue: total > 0 ? (totalRevenue / total).toFixed(2) : "0.00",
      highestRevenue: Math.max(0, ...orders.map((order) => order.paymentInfo?.revenue || 0)).toFixed(2),
    };
  }, [orders, statusCounts.Completed]);

  const statusChartOptions: ApexOptions = {
    labels: ["Created", "Ongoing", "Completed", "Cancelled"],
    colors: ["#3B82F6", "#F59E0B", "#22C55E", "#EF4444"],
    chart: {
      type: "donut",
      fontFamily: "Outfit, sans-serif",
      toolbar: { show: false },
    },
    legend: {
      position: "bottom",
    },
    dataLabels: {
      enabled: true,
    },
    stroke: {
      show: false,
    },
  };

  const revenueChartOptions: ApexOptions = {
    chart: {
      type: "line",
      height: 300,
      toolbar: { show: false },
      fontFamily: "Outfit, sans-serif",
    },
    colors: ["#465FFF"],
    stroke: {
      width: 3,
      curve: "smooth",
    },
    xaxis: {
      categories: monthlyRevenue.categories,
    },
    yaxis: {
      labels: {
        formatter: (value: number) => `$${value.toFixed(0)}`,
      },
    },
    dataLabels: {
      enabled: false,
    },
    tooltip: {
      y: {
        formatter: (value: number) => `$${value.toFixed(2)}`,
      },
    },
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
        Dashboard Overview
      </h1>

      {/* Real-time stats */}
      <WorkOrderMetrics />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">
            Work Order Status Distribution
          </h2>
          {loading ? (
            <p className="py-16 text-center text-sm text-gray-500">Loading chart...</p>
          ) : (
            <ReactApexChart
              options={statusChartOptions}
              series={[
                statusCounts.Created,
                statusCounts.Ongoing,
                statusCounts.Completed,
                statusCounts.Cancelled,
              ]}
              type="donut"
              height={320}
            />
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">
            Revenue Trend (Last 6 Months)
          </h2>
          {loading ? (
            <p className="py-16 text-center text-sm text-gray-500">Loading chart...</p>
          ) : (
            <ReactApexChart
              options={revenueChartOptions}
              series={[{ name: "Revenue", data: monthlyRevenue.values }]}
              type="line"
              height={320}
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-sm text-gray-500">Completion Rate</p>
          <p className="mt-2 text-2xl font-bold text-green-600">{insight.completionRate}%</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-sm text-gray-500">Average Revenue / Order</p>
          <p className="mt-2 text-2xl font-bold text-gray-800 dark:text-white/90">${insight.averageRevenue}</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-sm text-gray-500">Highest Single Order Revenue</p>
          <p className="mt-2 text-2xl font-bold text-blue-600">${insight.highestRevenue}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">
          Top Clients by Revenue
        </h2>
        {topClients.length === 0 ? (
          <p className="text-sm text-gray-500">No client revenue data available yet.</p>
        ) : (
          <div className="space-y-3">
            {topClients.map(([clientName, revenue], index) => (
              <div
                key={clientName}
                className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3 dark:border-gray-800"
              >
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  {index + 1}. {clientName}
                </p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">${revenue.toFixed(2)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
