import type { UnitSystem } from "../convertUnits";
import "./UnitSwitch.css";

const OPTIONS: { system: UnitSystem; label: string }[] = [
  { system: "metric", label: "Metric" },
  { system: "us", label: "US" },
];

export function UnitSwitch({
  value,
  onChange,
}: {
  value: UnitSystem;
  onChange: (system: UnitSystem) => void;
}) {
  return (
    <div className="unit-switch" role="group" aria-label="Units">
      {OPTIONS.map(({ system, label }) => (
        <button
          key={system}
          type="button"
          className={value === system ? "unit-switch-button unit-switch-button-selected" : "unit-switch-button"}
          aria-pressed={value === system}
          onClick={() => onChange(system)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
