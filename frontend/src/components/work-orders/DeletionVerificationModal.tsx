"use client";
import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/utils/api";

interface DeletionVerificationModalProps {
  isOpen: boolean;
  orderId: string;
  orderNumber: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DeletionVerificationModal({
  isOpen,
  orderId,
  orderNumber,
  onClose,
  onSuccess,
}: DeletionVerificationModalProps) {
  const [step, setStep] = useState<"confirm" | "verify">("confirm");
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [codeRequested, setCodeRequested] = useState(false);

  const handleRequestDeletion = async () => {
    setLoading(true);
    try {
      await api.post(`/work-orders/${orderId}/request-deletion`);
      toast.success("Verification code sent to email");
      setStep("verify");
      setCodeRequested(true);
      setVerificationCode("");
    } catch (error) {
      toast.error("Failed to request deletion verification");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndDelete = async () => {
    if (!verificationCode.trim()) {
      toast.warning("Please enter the verification code");
      return;
    }

    setLoading(true);
    try {
      await api.delete(`/work-orders/${orderId}/verify-delete`, {
        data: { verificationCode },
      });
      toast.success("Work order deleted successfully");
      setStep("confirm");
      setVerificationCode("");
      setCodeRequested(false);
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Failed to verify and delete"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep("confirm");
    setVerificationCode("");
    setCodeRequested(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 dark:bg-gray-800">
        <h2 className="mb-4 text-xl font-bold text-gray-800 dark:text-white">
          Delete Work Order {orderNumber}
        </h2>

        {step === "confirm" ? (
          <>
            <p className="mb-6 text-gray-600 dark:text-gray-300">
              To delete this work order, we'll send a verification code to your registered email address. This is a security measure to prevent accidental deletions.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleClose}
                disabled={loading}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleRequestDeletion}
                disabled={loading}
                className="flex-1 rounded-lg bg-red-500 px-4 py-2 text-white hover:bg-red-600 disabled:opacity-50"
              >
                {loading ? "Sending..." : "Continue"}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mb-4 text-gray-600 dark:text-gray-300">
              A verification code has been sent to your email. Enter it below to confirm deletion.
            </p>
            <input
              type="text"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.toUpperCase())}
              placeholder="Enter 6-digit code"
              maxLength={6}
              disabled={loading}
              className="mb-4 w-full rounded-lg border border-gray-300 px-4 py-2 text-center text-lg font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
              Code expires in 15 minutes
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setStep("confirm");
                  setVerificationCode("");
                }}
                disabled={loading}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300"
              >
                Back
              </button>
              <button
                onClick={handleVerifyAndDelete}
                disabled={loading || !verificationCode}
                className="flex-1 rounded-lg bg-red-500 px-4 py-2 text-white hover:bg-red-600 disabled:opacity-50"
              >
                {loading ? "Deleting..." : "Delete"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
