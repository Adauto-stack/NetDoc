import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search } from 'lucide-react';
import { Card } from "./ui/card";
function SearchBar(){
    return(
        <div>
            
                <Input type="text" placeholder="Pesquisar..." className="w-full" />
            
            
        </div>
    )
}
export default SearchBar;