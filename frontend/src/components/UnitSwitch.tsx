import type { UnitSystem } from "../convertUnits";
import { Button } from "./controls/Button";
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
        <Button
          key={system}
          variant="ghost"
          size="small"
          aria-pressed={value === system}
          onClick={() => onChange(system)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
