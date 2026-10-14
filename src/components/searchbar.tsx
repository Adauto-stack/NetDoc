import { Search } from "lucide-react";
import { Input } from "./ui/input";

function SearchBar() {
  return (
    <div className="relative w-full">
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <Input
        type="text"
        placeholder="Pesquisar..."
        className="h-10 w-full border-slate-200 bg-slate-50 pl-9 focus-visible:bg-white"
      />
    </div>
  );
}

export default SearchBar;