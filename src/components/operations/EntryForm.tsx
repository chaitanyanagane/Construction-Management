"use client";
import { useActionState } from "react";

type Result = { error?: string; message?: string };
interface Props {
  save: (previous: Result, data: FormData) => Promise<Result>;
  children: React.ReactNode;
  label: string;
}

/** Show validation feedback beside the operation and prevent repeated submissions. */
export function EntryForm({ save, children, label }: Props) {
  const [result, action, pending] = useActionState(save, {});
  return (
    <form
      action={action}
      className="grid gap-4 text-sm sm:grid-cols-2 [&_label]:grid [&_label]:gap-1.5 [&_label]:font-medium [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:rounded-lg [&_select]:rounded-lg [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:p-2.5 [&_select]:p-2.5"
    >
      {children}
      <div className="col-span-full flex flex-wrap items-center gap-3">
        <button
          disabled={pending}
          className="rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {pending ? "Saving…" : label}
        </button>
        {result.error ? (
          <p role="alert" className="text-rose-700">
            {result.error}
          </p>
        ) : (
          <p role="status" className="text-emerald-700">
            {result.message}
          </p>
        )}
      </div>
    </form>
  );
}
