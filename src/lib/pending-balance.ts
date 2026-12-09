export type InvoiceItemLike = {
  name?: string | null;
  description?: string | null;
};

/**
 * Extracts a referenced parent invoice number from pending-balance line items
 * so legacy pending-balance invoices resolve their original project total and deposit.
 */
export function extractParentInvoiceNumber(items: InvoiceItemLike[]): string | null {
  for (const item of items) {
    const text = `${item.name ?? ""}\n${item.description ?? ""}`;
    const match = text.match(
      /(?:Remaining balance for invoice|Remaining Balance - Invoice|Saldo pendiente - Factura)\s+([A-Za-z0-9-]+)/i
    );
    if (match?.[1]) {
      return match[1];
    }
  }
  return null;
}

/**
 * Normalizes legacy Spanish pending-balance item titles to English for display and PDFs.
 */
export function formatInvoiceItemName(name: string): string {
  return name.replace(/^Saldo pendiente - Factura\s+/i, "Remaining Balance - Invoice ");
}
