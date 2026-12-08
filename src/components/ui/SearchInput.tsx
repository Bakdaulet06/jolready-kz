import Icon from "./Icon.tsx";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
};

/** Search field with the magnifier icon, as in the step outline and the reference. */
export default function SearchInput({ value, onChange, placeholder, label }: Props) {
  return (
    <div className="relative">
      <Icon
        name="search"
        size={18}
        className="text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-sm focus:outline-none focus:border-warning focus:ring-2 focus:ring-warning"
      />
    </div>
  );
}
