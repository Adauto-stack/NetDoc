import SearchBar from "./searchbar";
import { Card } from "./ui/card";

function Layout({ Titulo, descricao }: { Titulo: string; descricao: string }) {
    return (
        <div>
            <div className="p-5">
                <Card className=" p-6 flex flex-col md:flex-row md:items-center justify-between gap-4  ">
                <h1 className="font-bold text-2xl">{Titulo}</h1>
                <h4 className="text-muted-foreground mt-0 ">{descricao}</h4>
                <SearchBar/>
                </Card>
            </div>
        </div>
    )
}
export default Layout;