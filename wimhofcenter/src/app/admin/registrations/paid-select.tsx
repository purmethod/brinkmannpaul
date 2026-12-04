"use client";

/** Payment status (Stripe follows in phase 2). Saves on change. */
export function PaidSelect({ value }: { value: string }) {
  return (
    <select
      name="paid_status"
      defaultValue={value}
      aria-label="Payment status"
      className="input !min-h-9 !w-auto !py-1 !text-[14px]"
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      <option value="unpaid">Unpaid</option>
      <option value="pending">Pending</option>
      <option value="paid">Paid</option>
      <option value="refunded">Refunded</option>
      <option value="waived">Waived</option>
    </select>
  );
}
