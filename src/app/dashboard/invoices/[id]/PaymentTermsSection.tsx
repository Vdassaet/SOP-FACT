"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_INVOICE_PAYMENT_TERMS } from "@/lib/invoice-defaults";

type PaymentTermsSectionProps = {
  invoiceId: string;
  initialPaymentTerms: string;
};

export default function PaymentTermsSection({
  invoiceId,
  initialPaymentTerms,
}: PaymentTermsSectionProps) {
  const router = useRouter();
  const [savedTerms, setSavedTerms] = useState(initialPaymentTerms);
  const [draft, setDraft] = useState(initialPaymentTerms);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setSavedTerms(initialPaymentTerms);
    if (!isEditing) {
      setDraft(initialPaymentTerms);
    }
  }, [initialPaymentTerms, isEditing]);

  const handleStartEdit = () => {
    setDraft(savedTerms);
    setStatusMessage(null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setDraft(savedTerms);
    setStatusMessage(null);
    setIsEditing(false);
  };

  const handleResetDefault = () => {
    setDraft(DEFAULT_INVOICE_PAYMENT_TERMS);
    setStatusMessage(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);

    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentTerms: draft }),
      });

      if (!res.ok) {
        throw new Error("Failed to update payment terms");
      }

      setSavedTerms(draft);
      setIsEditing(false);
      setStatusMessage({ type: "success", text: "Payment terms updated." });
      router.refresh();
    } catch (error) {
      console.error(error);
      setStatusMessage({
        type: "error",
        text: "Error saving payment terms. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Screen Payment Terms Editor */}
      <div
        className="hide-on-print"
        style={{
          marginTop: "2rem",
          backgroundColor: "white",
          padding: "1.5rem",
          borderRadius: "8px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          border: "1px solid #e5e7eb",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid #e5e7eb",
            paddingBottom: "0.5rem",
            marginBottom: "1rem",
            gap: "1rem",
          }}
        >
          <h2 style={{ fontSize: "1.25rem", fontWeight: "bold", margin: 0, color: "#111827" }}>
            Payment Terms
          </h2>
          {!isEditing && (
            <button
              type="button"
              onClick={handleStartEdit}
              style={{
                padding: "0.375rem 0.875rem",
                backgroundColor: "#f3f4f6",
                color: "#111827",
                border: "1px solid #d1d5db",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.875rem",
                fontWeight: "500",
              }}
            >
              Edit Text
            </button>
          )}
        </div>

        {isEditing ? (
          <div>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={4}
              placeholder="Enter payment terms for this invoice..."
              style={{
                width: "100%",
                padding: "0.75rem",
                border: "1px solid #d1d5db",
                borderRadius: "0.375rem",
                fontSize: "0.875rem",
                lineHeight: "1.5",
                color: "#111827",
                resize: "vertical",
                fontFamily: "inherit",
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
                marginTop: "0.75rem",
              }}
            >
              <button
                type="button"
                onClick={handleResetDefault}
                disabled={saving || draft === DEFAULT_INVOICE_PAYMENT_TERMS}
                style={{
                  padding: "0.5rem 0.75rem",
                  backgroundColor: "transparent",
                  color:
                    draft === DEFAULT_INVOICE_PAYMENT_TERMS ? "#9ca3af" : "#4b5563",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  cursor:
                    saving || draft === DEFAULT_INVOICE_PAYMENT_TERMS
                      ? "not-allowed"
                      : "pointer",
                  fontSize: "0.8125rem",
                  fontWeight: "500",
                }}
              >
                Reset to Default
              </button>

              <div style={{ display: "flex", gap: "0.75rem" }}>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  style={{
                    padding: "0.5rem 1rem",
                    backgroundColor: "white",
                    color: "#374151",
                    border: "1px solid #d1d5db",
                    borderRadius: "4px",
                    cursor: saving ? "not-allowed" : "pointer",
                    fontSize: "0.875rem",
                    fontWeight: "500",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  style={{
                    padding: "0.5rem 1rem",
                    backgroundColor: "#2563eb",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: saving ? "not-allowed" : "pointer",
                    fontSize: "0.875rem",
                    fontWeight: "500",
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? "Saving..." : "Save Terms"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p
            style={{
              margin: 0,
              fontSize: "0.875rem",
              lineHeight: "1.55",
              color: savedTerms.trim() === "" ? "#9ca3af" : "#4b5563",
              whiteSpace: "pre-wrap",
            }}
          >
            {savedTerms.trim() === "" ? "No payment terms specified." : savedTerms}
          </p>
        )}

        {statusMessage && (
          <p
            style={{
              margin: "0.75rem 0 0 0",
              fontSize: "0.8125rem",
              color: statusMessage.type === "error" ? "#dc2626" : "#166534",
            }}
          >
            {statusMessage.text}
          </p>
        )}
      </div>

      {/* Print Payment Terms */}
      {savedTerms.trim() !== "" && (
        <div
          className="print-only-block"
          style={{
            marginTop: "0.625rem",
            padding: "0.625rem 0.875rem",
            backgroundColor: "#f9fafb",
            border: "1px solid #e5e7eb",
            borderRadius: "6px",
            pageBreakInside: "avoid",
            breakInside: "avoid",
          }}
        >
          <p
            style={{
              margin: "0 0 0.25rem 0",
              fontSize: "0.8125rem",
              fontWeight: "700",
              color: "#111827",
            }}
          >
            Payment Terms
          </p>
          <p
            style={{
              margin: 0,
              fontSize: "0.75rem",
              lineHeight: "1.45",
              color: "#4b5563",
              whiteSpace: "pre-wrap",
            }}
          >
            {savedTerms}
          </p>
        </div>
      )}
    </>
  );
}
