"use client";

import { DEFAULT_INVOICE_PAYMENT_TERMS } from "@/lib/invoice-defaults";

type PaymentTermsFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

/**
 * Controlled textarea field for editing invoice payment terms with a reset-to-default control.
 */
export default function PaymentTermsField({ value, onChange }: PaymentTermsFieldProps) {
  const isDefault = value === DEFAULT_INVOICE_PAYMENT_TERMS;

  return (
    <div style={{ marginBottom: "2rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.5rem",
        }}
      >
        <label style={{ fontSize: "0.875rem", fontWeight: "500" }}>
          Payment Terms
        </label>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_INVOICE_PAYMENT_TERMS)}
          disabled={isDefault}
          style={{
            padding: "0.25rem 0.625rem",
            fontSize: "0.75rem",
            backgroundColor: "transparent",
            color: isDefault ? "#9ca3af" : "#4b5563",
            border: "1px solid #d1d5db",
            borderRadius: "4px",
            cursor: isDefault ? "not-allowed" : "pointer",
          }}
        >
          Reset to Default
        </button>
      </div>
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Enter payment terms..."
        style={{
          width: "100%",
          padding: "0.75rem",
          border: "1px solid #d1d5db",
          borderRadius: "0.375rem",
          fontFamily: "inherit",
          fontSize: "0.875rem",
          lineHeight: "1.5",
          resize: "vertical",
        }}
      />
    </div>
  );
}
