"use client";
import React, { useCallback, useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import api from "@/utils/api";
import Link from "next/link";
import { toast } from "react-toastify";
import DeletionVerificationModal from "./DeletionVerificationModal";
import DatePicker from "@/components/form/date-picker";

interface WorkOrder {
  _id: string;
  orderNumber: string;
  clientName: string;
  workType: string;
  status: string;
  paymentInfo: {
    clientPayment: number;
    revenue: number;
  };
  preferredDate: string;
  createdAt?: string;
}

export default function WorkOrderTable() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [allWorkOrders, setAllWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string>("");
  
  const [searchTerm, setSearchTerm] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");
  const [revenueSort, setRevenueSort] = useState("");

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
      toast.error("Failed to load work orders");
    } finally {
      setLoading(false);
    }
  };

  const deleteWorkOrder = (id: string, orderNumber: string) => {
    setSelectedOrderId(id);
    setSelectedOrderNumber(orderNumber);
    setDeleteModalOpen(true);
  };

  const handleDeleteSuccess = () => {
    fetchWorkOrders();
  };

  const applyFilters = () => {
    let filtered = [...allWorkOrders];

    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter((order) =>
        order.orderNumber.toLowerCase().includes(search) ||
        order.clientName.toLowerCase().includes(search) ||
        order.workType.toLowerCase().includes(search),
      );
    }

    if (clientFilter.trim()) {
      const client = clientFilter.toLowerCase();
      filtered = filtered.filter((order) =>
        order.clientName.toLowerCase().includes(client),
      );
    }

    if (statusFilter) {
      filtered = filtered.filter((order) => order.status === statusFilter);
    }

    if (startDateFilter || endDateFilter) {
      const start = startDateFilter ? new Date(startDateFilter) : null;
      const end = endDateFilter ? new Date(endDateFilter) : null;
      if (end) {
        end.setHours(23, 59, 59, 999);
      }

      filtered = filtered.filter((order) => {
        const orderDate = new Date(order.preferredDate || order.createdAt || "");
        if (Number.isNaN(orderDate.getTime())) return false;
        if (start && orderDate < start) return false;
        if (end && orderDate > end) return false;
        return true;
      });
    }

    if (revenueSort === "high-to-low") {
      filtered.sort(
        (first, second) => (second.paymentInfo?.revenue || 0) - (first.paymentInfo?.revenue || 0),
      );
    }

    if (revenueSort === "low-to-high") {
      filtered.sort(
        (first, second) => (first.paymentInfo?.revenue || 0) - (second.paymentInfo?.revenue || 0),
      );
    }

    setWorkOrders(filtered);
  };

  const handleStartDateChange = useCallback((selectedDates: Date[]) => {
    const date = selectedDates[0];
    if (!date) {
      setStartDateFilter("");
      return;
    }
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setStartDateFilter(value);
  }, []);

  const handleEndDateChange = useCallback((selectedDates: Date[]) => {
    const date = selectedDates[0];
    if (!date) {
      setEndDateFilter("");
      return;
    }
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setEndDateFilter(value);
  }, []);

  const resetFilters = () => {
    setSearchTerm("");
    setClientFilter("");
    setStatusFilter("");
    setStartDateFilter("");
    setEndDateFilter("");
    setRevenueSort("");
    setWorkOrders(allWorkOrders);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Created": return "info";
      case "Ongoing": return "warning";
      case "Completed": return "success";
      case "Cancelled": return "error";
      default: return "light";
    }
  };

  if (loading) return <div className="p-5">Loading work orders...</div>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.05] dark:bg-white/[0.03] md:grid-cols-2 lg:grid-cols-3">
        <div className="relative">
          <input
            type="text"
            placeholder="Search work order #, client, type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
          />
        </div>
        <div>
          <input
            type="text"
            placeholder="Filter by client name"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
        >
          <option value="">All Statuses</option>
          <option value="Created">Created</option>
          <option value="Ongoing">Ongoing</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <DatePicker
          id="work-order-start-date"
          placeholder="Start date"
          defaultDate={startDateFilter || undefined}
          onChange={handleStartDateChange}
        />
        <DatePicker
          id="work-order-end-date"
          placeholder="End date"
          defaultDate={endDateFilter || undefined}
          onChange={handleEndDateChange}
        />
        <select
          value={revenueSort}
          onChange={(e) => setRevenueSort(e.target.value)}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
        >
          <option value="">Revenue Sort</option>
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
          <div className="min-w-[1200px]">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Order #</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Client Name</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Date</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Work Type</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Status</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Revenue</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Actions</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {workOrders.length > 0 ? (
                  workOrders.map((order) => (
                    <TableRow key={order._id}>
                      <TableCell className="px-5 py-4 text-start font-medium text-gray-800 dark:text-white/90">{order.orderNumber}</TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{order.clientName}</TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{new Date(order.preferredDate || order.createdAt || "").toLocaleDateString()}</TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{order.workType}</TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <Badge size="sm" color={getStatusColor(order.status) as any}>{order.status}</Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-theme-sm dark:text-gray-400">${order.paymentInfo?.revenue?.toFixed(2) || "0.00"}</TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <div className="flex gap-3 font-medium">
                          <Link href={`/work-orders/${order._id}`} className="text-brand-500 hover:text-brand-600">View</Link>
                          <Link href={`/work-orders/${order._id}`} className="text-blue-500 hover:text-blue-600">Edit</Link>
                          <button onClick={() => deleteWorkOrder(order._id, order.orderNumber)} className="text-red-500 hover:text-red-600">Delete</button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <td colSpan={7} className="px-5 py-10 text-center text-gray-500">No work orders found matching your filters.</td>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
        <DeletionVerificationModal
          isOpen={deleteModalOpen}
          orderId={selectedOrderId}
          orderNumber={selectedOrderNumber}
          onClose={() => setDeleteModalOpen(false)}
          onSuccess={handleDeleteSuccess}
        />
      </div>
    </div>
  );
}
