"use client";
import React, { useEffect, useState } from "react";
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
}

export default function WorkOrderTable() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string>("");
  
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    fetchWorkOrders();
  }, []);

  const fetchWorkOrders = async () => {
    try {
      const { data } = await api.get("/work-orders");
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Created": return "info";
      case "Ongoing": return "warning";
      case "Completed": return "success";
      case "Cancelled": return "error";
      default: return "light";
    }
  };

  const filteredOrders = workOrders.filter(order => {
    const matchesSearch = 
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.workType.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "" || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) return <div className="p-5">Loading work orders...</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.05] dark:bg-white/[0.03]">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search by order #, client or type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
        <div className="max-w-full overflow-x-auto">
          <div className="min-w-[1102px]">
            <Table>
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                <TableRow>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Order #</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Client Name</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Work Type</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Status</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Revenue</TableCell>
                  <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Actions</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((order) => (
                    <TableRow key={order._id}>
                      <TableCell className="px-5 py-4 text-start font-medium text-gray-800 dark:text-white/90">{order.orderNumber}</TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{order.clientName}</TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">{order.workType}</TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <Badge size="sm" color={getStatusColor(order.status) as any}>{order.status}</Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-gray-500 text-theme-sm dark:text-gray-400">${order.paymentInfo?.revenue?.toFixed(2) || "0.00"}</TableCell>
                      <TableCell className="px-4 py-3 text-start">
                        <div className="flex gap-3 font-medium">
                          <Link href={`/work-orders/${order._id}`} className="text-brand-500 hover:text-brand-600">View</Link>
                          <button onClick={() => deleteWorkOrder(order._id, order.orderNumber)} className="text-red-500 hover:text-red-600">Delete</button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <td colSpan={6} className="px-5 py-10 text-center text-gray-500">No work orders found matching your search.</td>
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
