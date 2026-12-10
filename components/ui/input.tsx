import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";
import { useFieldContext } from "@/components/ui/field";
import { cn } from "@/lib/cn";

const base =
  "h-12 w-full min-w-0 rounded-xl border bg-bg px-3.5 text-[15px] font-medium tabular-nums text-fg outline-none transition-colors placeholder:font-normal placeholder:text-faint focus:border-paper disabled:opacity-60";

function border(error?: boolean) {
  return error ? "border-down" : "border-field";
}

/** Junta o `error` da prop ao do `Field` em volta e liga a mensagem dele ao campo. */
function useFieldProps(error: boolean | undefined, describedBy: string | undefined) {
  const field = useFieldContext();
  const invalid = error ?? field.invalid;
  return {
    invalid,
    "aria-invalid": invalid || undefined,
    "aria-required": field.required || undefined,
    "aria-describedby": [describedBy, field.describedBy].filter(Boolean).join(" ") || undefined,
  };
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  error?: boolean;
};

export const Input = ({ error, className, "aria-describedby": describedBy, ...props }: InputProps) => {
  const { invalid, ...aria } = useFieldProps(error, describedBy);
  return <input {...aria} className={cn(base, border(invalid), className)} {...props} />;
};

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  error?: boolean;
};

export const Select = ({ error, className, "aria-describedby": describedBy, ...props }: SelectProps) => {
  const { invalid, ...aria } = useFieldProps(error, describedBy);
  return <select {...aria} className={cn(base, border(invalid), className)} {...props} />;
};
