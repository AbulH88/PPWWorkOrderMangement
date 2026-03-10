"use client";
import React, { useCallback, useEffect, useState } from "react";
import api from "@/utils/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "react-toastify";
import DatePicker from "@/components/form/date-picker";

interface WorkOrder {
  _id: string;
  orderNumber: string;
  clientName: string;
  workType: string;
  status: string;
  paymentInfo: {
    clientPayment: number;
  };
  createdAt: string;
}

export default function InvoicesPage() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [allWorkOrders, setAllWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    searchTerm: "",
    clientName: "",
    status: "",
    startDate: "",
    endDate: "",
    amountSort: "",
  });

  useEffect(() => {
    fetchWorkOrders();
  }, []);

  const fetchWorkOrders = async () => {
    try {
      const { data } = await api.get("/work-orders");
      setAllWorkOrders(data);
      setWorkOrders(data);
    } catch (error) {
      console.error("Error fetching work orders:", error);
      toast.error("Failed to load work orders for invoices");
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...allWorkOrders];

    if (filters.searchTerm.trim()) {
      const search = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (order) =>
          order.orderNumber.toLowerCase().includes(search) ||
          order.clientName.toLowerCase().includes(search) ||
          order.workType.toLowerCase().includes(search),
      );
    }

    if (filters.clientName.trim()) {
      const client = filters.clientName.toLowerCase();
      filtered = filtered.filter((order) => order.clientName.toLowerCase().includes(client));
    }

    if (filters.status) {
      filtered = filtered.filter((order) => order.status === filters.status);
    }

    if (filters.startDate || filters.endDate) {
      const start = filters.startDate ? new Date(filters.startDate) : null;
      const end = filters.endDate ? new Date(filters.endDate) : null;
      if (end) end.setHours(23, 59, 59, 999);

      filtered = filtered.filter((order) => {
        const orderDate = new Date(order.createdAt);
        if (Number.isNaN(orderDate.getTime())) return false;
        if (start && orderDate < start) return false;
        if (end && orderDate > end) return false;
        return true;
      });
    }

    if (filters.amountSort === "high-to-low") {
      filtered.sort(
        (first, second) =>
          (second.paymentInfo?.clientPayment || 0) - (first.paymentInfo?.clientPayment || 0),
      );
    }

    if (filters.amountSort === "low-to-high") {
      filtered.sort(
        (first, second) =>
          (first.paymentInfo?.clientPayment || 0) - (second.paymentInfo?.clientPayment || 0),
      );
    }

    setWorkOrders(filtered);
  };

  const resetFilters = () => {
    setFilters({
      searchTerm: "",
      clientName: "",
      status: "",
      startDate: "",
      endDate: "",
      amountSort: "",
    });
    setWorkOrders(allWorkOrders);
  };

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleStartDateChange = useCallback((selectedDates: Date[]) => {
    const date = selectedDates[0];
    if (!date) {
      setFilters((prev) => ({ ...prev, startDate: "" }));
      return;
    }
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setFilters((prev) => ({ ...prev, startDate: value }));
  }, []);

  const handleEndDateChange = useCallback((selectedDates: Date[]) => {
    const date = selectedDates[0];
    if (!date) {
      setFilters((prev) => ({ ...prev, endDate: "" }));
      return;
    }
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setFilters((prev) => ({ ...prev, endDate: value }));
  }, []);

  const downloadInvoice = async (id: string, orderNumber: string) => {
    try {
      const response = await api.get(`/work-orders/${id}/invoice`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Invoice_${orderNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error("Failed to download invoice");
    }
  };

  if (loading) return <div className="p-5">Loading invoices...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
        Invoices
      </h1>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.05] dark:bg-white/[0.03] md:grid-cols-2 lg:grid-cols-3">
        <div>
          <input
            type="text"
            name="searchTerm"
            value={filters.searchTerm}
            onChange={handleFilterChange}
            placeholder="Search invoice #, client, type..."
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
          />
        </div>
        <div>
          <input
            type="text"
            name="clientName"
            value={filters.clientName}
            onChange={handleFilterChange}
            placeholder="Filter by client name"
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
          />
        </div>
        <select
          name="status"
          value={filters.status}
          onChange={handleFilterChange}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
        >
          <option value="">All Statuses</option>
          <option value="Created">Created</option>
          <option value="Ongoing">Ongoing</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <DatePicker
          id="invoice-start-date"
          placeholder="Start date"
          defaultDate={filters.startDate || undefined}
          onChange={handleStartDateChange}
        />
        <DatePicker
          id="invoice-end-date"
          placeholder="End date"
          defaultDate={filters.endDate || undefined}
          onChange={handleEndDateChange}
        />
        <select
          name="amountSort"
          value={filters.amountSort}
          onChange={handleFilterChange}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
        >
          <option value="">Amount Sort</option>
          <option value="high-to-low">High to Low</option>
          <option value="low-to-high">Low to High</option>
        </select>
        <div className="flex gap-2 md:col-span-2 lg:col-span-3">
          <button
            onClick={applyFilters}
            className="rounded-lg bg-brand-500 px-5 py-2 text-sm font-medium text-white hover:bg-brand-600"
          >
            Search
          </button>
          <button
            onClick={resetFilters}
            className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
        <div className="max-w-full overflow-x-auto">
          <div className="min-w-[1102px]">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Order #
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Client
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Date
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Amount
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Status
                  </TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">
                    Action
                  </TableCell>
                </TableRow>
              </TableHeader>

              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {workOrders.map((order) => (
                  <TableRow key={order._id}>
                    <TableCell className="px-5 py-4 text-start font-medium text-gray-800 dark:text-white/90">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      {order.clientName}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      ${order.paymentInfo.clientPayment.toFixed(2)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      {order.status}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-start">
                      <button
                        onClick={() => downloadInvoice(order._id, order.orderNumber)}
                        className="text-brand-500 hover:text-brand-600 font-medium"
                      >
                        Download PDF
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {workOrders.length === 0 && (
              <div className="p-10 text-center text-gray-500">
                No invoices found matching your filters.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
