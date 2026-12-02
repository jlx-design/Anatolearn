export default function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-[12.5px] transition-colors ${
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-secondary'
      }`}
    >
      {children}
    </button>
  );
}
