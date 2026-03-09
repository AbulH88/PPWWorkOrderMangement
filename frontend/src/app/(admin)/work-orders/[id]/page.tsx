"use client";
import React, { useEffect, useState, use } from "react";
import api from "@/utils/api";
import Badge from "@/components/ui/badge/Badge";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";

export default function WorkOrderDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [workOrder, setWorkOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchWorkOrder();
  }, [id]);

  const fetchWorkOrder = async () => {
    try {
      const { data } = await api.get(`/work-orders/${id}`);
      setWorkOrder(data);
      setStatus(data.status);
    } catch (error) {
      toast.error("Failed to load work order");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch(`/work-orders/${id}/status`, { status, details: note });
      toast.success("Status updated!");
      setNote("");
      fetchWorkOrder();
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleDownloadInvoice = async () => {
    try {
      const response = await api.get(`/work-orders/${id}/invoice`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Invoice_${workOrder.orderNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      toast.error("Failed to download invoice");
    }
  };

  if (loading) return <div className="p-10">Loading details...</div>;
  if (!workOrder) return <div className="p-10 text-red-500">Work order not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">
          Work Order: {workOrder.orderNumber}
        </h1>
        <div className="flex gap-2">
          <button 
            onClick={handleDownloadInvoice}
            className="rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600"
          >
            Download Invoice
          </button>
          <Badge color="info" size="md">{workOrder.status}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: General Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">Project Details</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Client</p>
                <p className="font-medium">{workOrder.clientName}</p>
              </div>
              <div>
                <p className="text-gray-500">Work Type</p>
                <p className="font-medium">{workOrder.workType}</p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-500">Address</p>
                <p className="font-medium">{workOrder.address}</p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-500">Details</p>
                <p className="font-medium">{workOrder.details}</p>
              </div>
            </div>
          </div>

          {/* Media Gallery */}
          {workOrder.media && workOrder.media.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
              <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">Photos & Videos</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {workOrder.media.map((file: string, index: number) => {
                  const isVideo = file.match(/\.(mp4|webm|ogg)$/i);
                  const fileUrl = `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000'}${file}`;
                  return (
                    <div key={index} className="overflow-hidden rounded-lg border dark:border-gray-700">
                      {isVideo ? (
                        <video src={fileUrl} controls className="h-40 w-full object-cover" />
                      ) : (
                        <img src={fileUrl} alt="Work order media" className="h-40 w-full object-cover" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Activity Log */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">Activity Log</h3>
            <div className="space-y-4">
              {workOrder.activities.map((activity: any, index: number) => (
                <div key={index} className="flex gap-4 border-l-2 border-brand-500 pl-4 py-1">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-800 dark:text-white/90">
                      {activity.action.toUpperCase()} by {activity.user?.name || "User"}
                    </p>
                    <p className="text-xs text-gray-500">{activity.details}</p>
                    <p className="text-[10px] text-gray-400 mt-1">
                      {new Date(activity.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Actions & Financials */}
        <div className="space-y-6">
          {/* Status Update Form */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">Update Status</h3>
            <form onSubmit={handleStatusUpdate} className="space-y-4">
              <select 
                value={status} 
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                <option value="Created">Created</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <textarea
                placeholder="Add a note about this status update..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                rows={3}
              ></textarea>
              <button 
                type="submit"
                className="w-full rounded-lg bg-brand-500 py-2 text-sm font-medium text-white hover:bg-brand-600"
              >
                Update Status
              </button>
            </form>
          </div>

          {/* Financial Summary */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">Financials</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span>Client Payment:</span>
                <span className="font-bold">${workOrder.paymentInfo.clientPayment}</span>
              </div>
              <div className="flex justify-between text-red-500">
                <span>Parts Cost:</span>
                <span>-${workOrder.paymentInfo.partsPrice}</span>
              </div>
              <div className="flex justify-between text-red-500 border-b pb-2">
                <span>Worker Pay:</span>
                <span>-${workOrder.paymentInfo.workerPayment}</span>
              </div>
              <div className="flex justify-between text-green-600 font-bold pt-1">
                <span>Revenue:</span>
                <span>${workOrder.paymentInfo.revenue}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
