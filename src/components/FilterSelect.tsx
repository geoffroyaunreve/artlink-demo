type FilterSelectProps = {
  label: string;
  value: string;
  allLabel: string;
  options: Array<{ code: string; label: string }>;
  onChange: (value: string) => void;
};

export function FilterSelect({
  label,
  value,
  allLabel,
  options,
  onChange,
}: FilterSelectProps) {
  return (
    <label className="grid min-w-0 gap-2 text-xs font-semibold text-zinc-600">
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full min-w-0 border border-black/25 bg-transparent px-3 text-sm font-normal text-zinc-950 outline-none focus:border-zinc-950"
      >
        <option value="all">{allLabel}</option>
        {value !== "all" && !options.some(option => option.code === value) && <option value={value}>{value}</option>}
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
