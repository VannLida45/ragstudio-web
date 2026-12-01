import { useId } from "react";
import { RadioGroupItem } from "@/components/ui/radio-group";

/**
 * One choice in a RadioGroup, drawn as a bordered card with a short
 * description. Must be rendered inside a <RadioGroup>.
 */
export function RadioCard({
  value,
  checked,
  label,
  description,
}: {
  value: string;
  /** Only used for the card's own highlight; RadioGroup owns the state. */
  checked: boolean;
  label: string;
  description?: string;
}) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className={`rounded-small flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
        checked ? "border-line-strong bg-selected-tint" : "border-line bg-card"
      }`}
    >
      <RadioGroupItem id={id} value={value} className="mt-0.5" />
      <span>
        <span className="text-p4 text-ink block">{label}</span>
        {description && (
          <span className="text-c1 text-ink-secondary mt-0.5 block">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
