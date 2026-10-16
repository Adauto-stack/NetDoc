function MensagemErro({ texto }: { texto?: string }) {
  if (!texto) return null;
  return <p className="text-sm text-red-600">{texto}</p>;
}

export default MensagemErro;