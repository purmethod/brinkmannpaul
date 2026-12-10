"use client";

import { useFormStatus } from "react-dom";

/** A submit button that asks once before doing something that cannot be undone. */
export function ConfirmButton({
  children,
  question,
  className = "btn btn-line btn-sm",
  name,
  value,
}: {
  children: React.ReactNode;
  question: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      {pending ? "…" : children}
    </button>
  );
}
