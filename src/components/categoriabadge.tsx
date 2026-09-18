interface CategoriaBadgeProps {
  categoria: string;
}

function CategoriaBadge({ categoria }: CategoriaBadgeProps) {
  return (
    <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2 py-1 rounded-md">
      {categoria}
    </span>
  );
}

export default CategoriaBadge;