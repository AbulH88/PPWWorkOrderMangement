"use client";
import React, { useCallback, useState } from "react";
import api from "@/utils/api";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import DatePicker from "@/components/form/date-picker";

type FormErrors = {
  orderNumber?: string;
  clientName?: string;
  address?: string;
  workType?: string;
  preferredDate?: string;
  details?: string;
  clientPayment?: string;
  workerPayment?: string;
  partsPrice?: string;
};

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
      partsPrice: "",
      workerPayment: "",
    },
  });
  const [mediaFiles, setMediaFiles] = useState<FileList | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name.includes("paymentInfo.")) {
      const paymentField = name.split(".")[1];
      setFormData((prev) => ({
        ...prev,
        paymentInfo: {
          ...prev.paymentInfo,
          [paymentField]: value,
        },
      }));

      const errorField = paymentField as keyof FormErrors;
      if (errors[errorField]) {
        setErrors((prev) => ({ ...prev, [errorField]: undefined }));
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));

      const field = name as keyof FormErrors;
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    }
  };

  const handleDateChange = useCallback((selectedDates: Date[]) => {
    const date = selectedDates[0];
    if (!date) {
      setFormData((prev) => ({ ...prev, preferredDate: "" }));
      return;
    }

    const formatted = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setFormData((prev) => ({ ...prev, preferredDate: formatted }));

    if (errors.preferredDate) {
      setErrors((prev) => ({ ...prev, preferredDate: undefined }));
    }
  }, [errors.preferredDate]);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!formData.orderNumber.trim()) nextErrors.orderNumber = "Work order number is required";
    if (!formData.clientName.trim()) nextErrors.clientName = "Client name is required";
    if (!formData.address.trim()) nextErrors.address = "Address is required";
    if (!formData.workType.trim()) nextErrors.workType = "Work type is required";
    if (!formData.preferredDate) nextErrors.preferredDate = "Preferred date is required";
    if (!formData.details.trim()) nextErrors.details = "Work order details are required";

    if (formData.details.trim() && formData.details.trim().length < 10) {
      nextErrors.details = "Details must be at least 10 characters";
    }

    const clientPayment = parseFloat(String(formData.paymentInfo.clientPayment));
    if (formData.paymentInfo.clientPayment === "" || Number.isNaN(clientPayment)) {
      nextErrors.clientPayment = "Client payment is required";
    } else if (clientPayment < 0) {
      nextErrors.clientPayment = "Client payment cannot be negative";
    }

    const workerPayment = parseFloat(String(formData.paymentInfo.workerPayment));
    if (formData.paymentInfo.workerPayment === "" || Number.isNaN(workerPayment)) {
      nextErrors.workerPayment = "Worker payment is required";
    } else if (workerPayment < 0) {
      nextErrors.workerPayment = "Worker payment cannot be negative";
    }

    if (formData.paymentInfo.partsPrice !== "") {
      const partsPrice = parseFloat(String(formData.paymentInfo.partsPrice));
      if (Number.isNaN(partsPrice) || partsPrice < 0) {
        nextErrors.partsPrice = "Parts price must be a valid non-negative number";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setMediaFiles(e.target.files);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      toast.error("Please fix form errors before submitting");
      return;
    }

    const data = new FormData();
    
    // Append fields
    data.append("orderNumber", formData.orderNumber);
    data.append("details", formData.details);
    data.append("address", formData.address);
    data.append("workType", formData.workType);
    data.append("clientName", formData.clientName);
    data.append("preferredDate", formData.preferredDate);
    data.append(
      "paymentInfo",
      JSON.stringify({
        clientPayment: parseFloat(String(formData.paymentInfo.clientPayment)) || 0,
        partsPrice: parseFloat(String(formData.paymentInfo.partsPrice)) || 0,
        workerPayment: parseFloat(String(formData.paymentInfo.workerPayment)) || 0,
      }),
    );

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
              Work Order Number <span className="text-error-500">*</span>
            </label>
            <input
              type="text"
              name="orderNumber"
              value={formData.orderNumber}
              onChange={handleChange}
              placeholder="e.g. WO-1001"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
            {errors.orderNumber && <p className="mt-1 text-xs text-error-500">{errors.orderNumber}</p>}
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Client Name <span className="text-error-500">*</span>
            </label>
            <input
              type="text"
              name="clientName"
              value={formData.clientName}
              onChange={handleChange}
              placeholder="e.g. John Doe"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
            {errors.clientName && <p className="mt-1 text-xs text-error-500">{errors.clientName}</p>}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
            Address <span className="text-error-500">*</span>
          </label>
          <input
            type="text"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="e.g. 123 Main St, New York"
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
          />
          {errors.address && <p className="mt-1 text-xs text-error-500">{errors.address}</p>}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Work Type <span className="text-error-500">*</span>
            </label>
            <input
              type="text"
              name="workType"
              value={formData.workType}
              onChange={handleChange}
              placeholder="e.g. Plumbing, Electrical"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
            {errors.workType && <p className="mt-1 text-xs text-error-500">{errors.workType}</p>}
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Preferred Date <span className="text-error-500">*</span>
            </label>
            <DatePicker
              id="create-work-order-preferred-date"
              placeholder="Select preferred date"
              defaultDate={formData.preferredDate || undefined}
              onChange={handleDateChange}
            />
            {errors.preferredDate && <p className="mt-1 text-xs text-error-500">{errors.preferredDate}</p>}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
            Work Order Details <span className="text-error-500">*</span>
          </label>
          <textarea
            name="details"
            value={formData.details}
            onChange={handleChange}
            rows={4}
            placeholder="Describe the work to be done..."
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
          ></textarea>
          {errors.details && <p className="mt-1 text-xs text-error-500">{errors.details}</p>}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Client Payment ($) <span className="text-error-500">*</span>
            </label>
            <input
              type="number"
              name="paymentInfo.clientPayment"
              value={formData.paymentInfo.clientPayment}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
            {errors.clientPayment && <p className="mt-1 text-xs text-error-500">{errors.clientPayment}</p>}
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
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
            {errors.partsPrice && <p className="mt-1 text-xs text-error-500">{errors.partsPrice}</p>}
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
              Worker Payment ($) <span className="text-error-500">*</span>
            </label>
            <input
              type="number"
              name="paymentInfo.workerPayment"
              value={formData.paymentInfo.workerPayment}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800"
            />
            {errors.workerPayment && <p className="mt-1 text-xs text-error-500">{errors.workerPayment}</p>}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-800 dark:text-white/90">
            Upload Photos/Videos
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
