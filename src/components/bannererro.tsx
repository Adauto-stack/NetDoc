interface BannerErroProps {
  texto: string | null;
  aoFechar: () => void;
}

function BannerErro({ texto, aoFechar }: BannerErroProps) {
  if (!texto) return null;

  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <span>{texto}</span>
      <button type="button" onClick={aoFechar} className="shrink-0 font-medium underline">
        Fechar
      </button>
    </div>
  );
}

export default BannerErro;