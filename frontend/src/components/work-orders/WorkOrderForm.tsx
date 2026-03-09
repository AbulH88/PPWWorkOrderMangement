"use client";
import React, { useState } from "react";
import api from "@/utils/api";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";

export default function WorkOrderForm() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    orderNumber: "",
    details: "",
    address: "",
    workType: "",
    clientName: "",
    preferredDate: "",
    paymentInfo: {
      clientPayment: "",
      partsPrice: 0,
      workerPayment: "",
    },
  });
  const [mediaFiles, setMediaFiles] = useState<FileList | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name.includes("paymentInfo.")) {
      const field = name.split(".")[1];
      setFormData((prev) => ({
        ...prev,
        paymentInfo: {
          ...prev.paymentInfo,
          [field]: parseFloat(value) || 0,
        },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setMediaFiles(e.target.files);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = new FormData();
    
    // Append fields
    data.append("orderNumber", formData.orderNumber);
    data.append("details", formData.details);
    data.append("address", formData.address);
    data.append("workType", formData.workType);
    data.append("clientName", formData.clientName);
    data.append("preferredDate", formData.preferredDate);
    data.append("paymentInfo", JSON.stringify(formData.paymentInfo));

    // Append files
    if (mediaFiles) {
      Array.from(mediaFiles).forEach((file) => {
        data.append("media", file);
      });
    }

    try {
      await api.post("/work-orders", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Work order created successfully");
      router.push("/work-orders");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create work order");
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Work Order Number
            </label>
            <input
              type="text"
              name="orderNumber"
              value={formData.orderNumber}
              onChange={handleChange}
              required
              placeholder="e.g. WO-1001"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Client Name
            </label>
            <input
              type="text"
              name="clientName"
              value={formData.clientName}
              onChange={handleChange}
              required
              placeholder="e.g. John Doe"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
            Address
          </label>
          <input
            type="text"
            name="address"
            value={formData.address}
            onChange={handleChange}
            required
            placeholder="e.g. 123 Main St, New York"
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Work Type
            </label>
            <input
              type="text"
              name="workType"
              value={formData.workType}
              onChange={handleChange}
              required
              placeholder="e.g. Plumbing, Electrical"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Preferred Date
            </label>
            <input
              type="date"
              name="preferredDate"
              value={formData.preferredDate}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
            Work Order Details
          </label>
          <textarea
            name="details"
            value={formData.details}
            onChange={handleChange}
            required
            rows={4}
            placeholder="Describe the work to be done..."
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
          ></textarea>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Client Payment ($)
            </label>
            <input
              type="number"
              name="paymentInfo.clientPayment"
              value={formData.paymentInfo.clientPayment}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Parts Price ($)
            </label>
            <input
              type="number"
              name="paymentInfo.partsPrice"
              value={formData.paymentInfo.partsPrice}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Worker Payment ($)
            </label>
            <input
              type="number"
              name="paymentInfo.workerPayment"
              value={formData.paymentInfo.workerPayment}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
            Upload Photos/Videos (Max 10)
          </label>
          <input
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={handleFileChange}
            className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none dark:border-gray-700 dark:bg-gray-800"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-brand-500 px-8 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
          >
            Save Work Order
          </button>
        </div>
      </form>
    </div>
  );
}
