import prisma from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import PrintButton from "./PrintButton";
import AddPaymentButton from "@/components/AddPaymentButton";
import PaymentTermsSection from "./PaymentTermsSection";
import { DEFAULT_INVOICE_PAYMENT_TERMS } from "@/lib/invoice-defaults";
import {
  extractParentInvoiceNumber,
  formatInvoiceItemName,
} from "@/lib/pending-balance";

export default async function InvoiceDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  
  const invoice = await prisma.invoice.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      items: true,
      payments: true
    }
  });

  if (!invoice) {
    notFound();
  }

  // Helper to format currency
  const formatCurrency = (val: any) => {
    const num = parseFloat(val);
    return isNaN(num) ? "$0.00" : `$${num.toFixed(2)}`;
  };

  const amountPaid = invoice.payments.reduce((acc, payment) => acc + payment.amount, 0);
  const balanceDue = Math.max(0, invoice.total - amountPaid);

  // Resolve original project total and prior deposit for pending-balance invoices
  let resolvedProjectTotal: number | null = invoice.projectTotal ?? null;
  let resolvedPriorDeposit: number | null = invoice.priorDeposit ?? null;

  if (resolvedProjectTotal === null || resolvedPriorDeposit === null) {
    const parentNumber = !invoice.parentInvoiceId
      ? extractParentInvoiceNumber(invoice.items)
      : null;

    if (invoice.parentInvoiceId || parentNumber) {
      const parentInvoice = await prisma.invoice.findUnique({
        where: invoice.parentInvoiceId
          ? { id: invoice.parentInvoiceId }
          : { number: parentNumber! },
        include: { payments: true },
      });

      if (parentInvoice) {
        const parentPaid = parentInvoice.payments.reduce(
          (acc, payment) => acc + payment.amount,
          0
        );
        resolvedProjectTotal = resolvedProjectTotal ?? parentInvoice.total;
        resolvedPriorDeposit = resolvedPriorDeposit ?? parentPaid;
      }
    }
  }

  const isPendingBalanceInvoice =
    resolvedProjectTotal !== null && resolvedPriorDeposit !== null;
  const priorDepositPaid = resolvedPriorDeposit ?? 0;
  const pendingBalanceTotal = invoice.total;
  const projectTotalCost = isPendingBalanceInvoice
    ? Math.abs(resolvedProjectTotal! - priorDepositPaid - pendingBalanceTotal) < 0.01
      ? resolvedProjectTotal!
      : priorDepositPaid + pendingBalanceTotal
    : invoice.total;

  return (
    <div className="print-block invoice-print-page" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* Print Header (Logo) */}
      <div className="print-only invoice-print-logo-wrap" style={{ justifyContent: 'center', marginBottom: '2rem' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="NJ Fence Logo" loading="eager" decoding="sync" className="invoice-print-logo" style={{ height: '80px', objectFit: 'contain' }} />
      </div>

      {/* Header Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }} className="hide-on-print">
        <div>
          <Link href="/dashboard/invoices" style={{ color: '#6b7280', textDecoration: 'none', fontSize: '0.875rem' }}>
            &larr; Back to Invoices
          </Link>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#111827', marginTop: '0.5rem' }}>
            Invoice {invoice.number}
          </h1>
          <span style={{ 
              display: 'inline-block',
              marginTop: '0.5rem',
              backgroundColor: invoice.status === 'PAID' ? '#dcfce7' : (invoice.status === 'PARTIAL' ? '#fef3c7' : '#fee2e2'), 
              color: invoice.status === 'PAID' ? '#166534' : (invoice.status === 'PARTIAL' ? '#92400e' : '#991b1b'), 
              padding: '0.25rem 0.75rem', 
              borderRadius: '9999px', 
              fontSize: '0.75rem', 
              fontWeight: 'bold' 
            }}>
              {invoice.status}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <Link
            href={`/dashboard/invoices/${invoice.id}/edit`}
            style={{
              backgroundColor: 'white',
              color: '#374151',
              border: '1px solid #d1d5db',
              padding: '0.5rem 1rem',
              borderRadius: '4px',
              textDecoration: 'none',
              fontWeight: '500',
            }}
          >
            Edit Invoice
          </Link>
          <AddPaymentButton invoiceId={invoice.id} balanceDue={balanceDue} />
          <PrintButton />
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid-responsive-2-1 print-block invoice-print-grid" style={{ gap: '2rem' }}>
        
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Info Card */}
          <div className="invoice-print-card" style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem', marginBottom: '1rem' }}>Customer Information</h2>
            <div className="grid-responsive print-two-col invoice-print-info-grid" style={{ gap: '1rem' }}>
              <div>
                <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, fontWeight: 'bold', textTransform: 'uppercase' }}>Customer</p>
                <p style={{ margin: '0.25rem 0 1rem 0' }}>{invoice.customer?.name} {invoice.customer?.company ? `(${invoice.customer.company})` : ''}</p>
                
                <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, fontWeight: 'bold', textTransform: 'uppercase' }}>Phone</p>
                <p style={{ margin: '0.25rem 0 1rem 0' }}>{invoice.customer?.phone || 'N/A'}</p>

                {invoice.customer?.email && invoice.customer.email.trim() !== '' && (
                  <>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, fontWeight: 'bold', textTransform: 'uppercase' }}>Email</p>
                    <p style={{ margin: '0.25rem 0 0 0' }}>{invoice.customer.email}</p>
                  </>
                )}
              </div>
              <div>
                <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, fontWeight: 'bold', textTransform: 'uppercase' }}>Date Issued</p>
                <p style={{ margin: '0.25rem 0 1rem 0' }}>{new Date(invoice.date).toLocaleDateString()}</p>
                
                <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, fontWeight: 'bold', textTransform: 'uppercase' }}>Payment Due</p>
                <p style={{ margin: '0.25rem 0 1rem 0' }}>Within 21 days of project completion.</p>
              </div>
            </div>
          </div>

          {/* Items Card */}
          <div className="invoice-print-card" style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem', marginBottom: '1rem' }}>Line Items</h2>
            <div className="table-responsive">
              <table className="invoice-print-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '0.5rem', borderBottom: '2px solid #e5e7eb', color: '#374151', fontSize: '0.875rem' }}>Item / Description</th>
                  <th style={{ textAlign: 'center', padding: '0.5rem', borderBottom: '2px solid #e5e7eb', color: '#374151', fontSize: '0.875rem' }}>Qty</th>
                  <th style={{ textAlign: 'right', padding: '0.5rem', borderBottom: '2px solid #e5e7eb', color: '#374151', fontSize: '0.875rem' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items && invoice.items.map((it: any) => (
                  <tr key={it.id}>
                    <td style={{ padding: '0.75rem 0.5rem', borderBottom: '1px solid #f3f4f6' }}>
                      <strong>{formatInvoiceItemName(it.name)}</strong><br/>
                      <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>{it.description}</span>
                    </td>
                    <td style={{ textAlign: 'center', padding: '0.75rem 0.5rem', borderBottom: '1px solid #f3f4f6' }}>{it.quantity}</td>
                    <td style={{ textAlign: 'right', padding: '0.75rem 0.5rem', borderBottom: '1px solid #f3f4f6', fontWeight: 'bold' }}>{formatCurrency(it.total)}</td>
                  </tr>
                ))}
                {(!invoice.items || invoice.items.length === 0) && (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', padding: '1rem', color: '#9ca3af' }}>No items detailed.</td>
                  </tr>
                )}
              </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Financial Summary */}
          <div className="invoice-print-summary" style={{ backgroundColor: '#f9fafb', color: '#111827', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', pageBreakInside: 'avoid', breakInside: 'avoid' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#111827' }}>Financial Summary</h2>

            {isPendingBalanceInvoice ? (
              <>
                <div className="invoice-print-summary-total" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 'bold', color: '#111827', paddingBottom: '0.75rem', borderBottom: '2px solid #e5e7eb', marginBottom: '0.75rem' }}>
                  <span>Total Project Cost:</span>
                  <span>{formatCurrency(projectTotalCost)}</span>
                </div>

                <div className="invoice-print-summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: '#4b5563' }}>Deposit Paid:</span>
                  <span style={{ color: '#166534', fontWeight: '500' }}>-{formatCurrency(priorDepositPaid)}</span>
                </div>

                <div className="invoice-print-summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #e5e7eb', fontWeight: '600', color: '#111827' }}>
                  <span>Pending Balance:</span>
                  <span>{formatCurrency(pendingBalanceTotal)}</span>
                </div>

                <div className="invoice-print-summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span style={{ color: '#4b5563' }}>Final Payment / Paid:</span>
                  <span style={{ color: '#166534', fontWeight: '500' }}>-{formatCurrency(amountPaid)}</span>
                </div>

                <div className="invoice-print-summary-balance" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 'bold', color: '#111827', borderTop: '2px solid #e5e7eb', paddingTop: '1rem' }}>
                  <span>Balance Due:</span>
                  <span>{formatCurrency(balanceDue)}</span>
                </div>
              </>
            ) : (
              <>
                <div className="invoice-print-summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: '#4b5563' }}>Subtotal:</span>
                  <span style={{ fontWeight: '500' }}>{formatCurrency(invoice.subtotal)}</span>
                </div>
                <div className="invoice-print-summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <span style={{ color: '#4b5563' }}>Tax:</span>
                  <span style={{ fontWeight: '500' }}>{formatCurrency(invoice.tax)}</span>
                </div>
                
                <div className="invoice-print-summary-total" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 'bold', color: '#111827', borderTop: '2px solid #e5e7eb', paddingTop: '1rem', marginBottom: '1rem' }}>
                  <span>Total:</span>
                  <span>{formatCurrency(invoice.total)}</span>
                </div>

                <div className="invoice-print-summary-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: '#4b5563' }}>Deposit / Paid:</span>
                  <span style={{ color: '#166534', fontWeight: '500' }}>-{formatCurrency(amountPaid)}</span>
                </div>

                <div className="invoice-print-summary-balance" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 'bold', color: '#111827', borderTop: '2px solid #e5e7eb', paddingTop: '1rem' }}>
                  <span>Balance Due:</span>
                  <span>{formatCurrency(balanceDue)}</span>
                </div>
              </>
            )}
          </div>

        </div>
      </div>

      {/* Payment Terms (Screen Editor + Print Layout) */}
      <PaymentTermsSection
        invoiceId={invoice.id}
        initialPaymentTerms={invoice.paymentTerms ?? DEFAULT_INVOICE_PAYMENT_TERMS}
      />

      {/* Print Footer (Thank-You Message) */}
      <div
        className="print-only-block"
        style={{
          marginTop: '0.625rem',
          paddingTop: '0.625rem',
          borderTop: '1px solid #d1d5db',
          textAlign: 'center',
          pageBreakInside: 'avoid',
          breakInside: 'avoid',
        }}
      >
        <p
          style={{
            margin: '0 auto',
            maxWidth: '640px',
            fontSize: '0.8125rem',
            lineHeight: '1.45',
            color: '#4b5563',
            fontWeight: '400',
          }}
        >
          Thank you for trusting NJ Fence and Railing LLC with your project. We truly appreciate your business and look forward to providing you with quality craftsmanship and excellent service.
        </p>
      </div>

    </div>
  );
}
