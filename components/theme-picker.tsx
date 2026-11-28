import { cn } from "@/lib/cn";
import type { Theme } from "@/lib/theme";

type ThemePickerProps = {
  /** a escolha salva; `null` segue o sistema */
  choice: Theme | null;
  onChoose: (theme: Theme) => void;
  onFollowSystem: () => void;
};

const OPTIONS: { value: Theme | null; label: string }[] = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Escuro" },
  { value: null, label: "Sistema" },
];

/** Claro, escuro ou o do sistema, em três botões. */
export const ThemePicker = ({ choice, onChoose, onFollowSystem }: ThemePickerProps) => (
  <div role="group" aria-label="Tema" className="grid grid-cols-3 gap-1 rounded-xl bg-raised p-1">
    {OPTIONS.map((o) => {
      const active = choice === o.value;
      return (
        <button
          key={o.label}
          type="button"
          aria-pressed={active}
          onClick={() => (o.value ? onChoose(o.value) : onFollowSystem())}
          className={cn(
            "h-10 rounded-[9px] text-sm transition-colors",
            active ? "bg-surface font-semibold text-fg shadow-sm" : "font-medium text-fg-soft hover:text-fg",
          )}
        >
          {o.label}
        </button>
      );
    })}
  </div>
);
