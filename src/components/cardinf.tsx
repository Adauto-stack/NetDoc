import { Card } from "@/components/ui/card"



function CardInfo({icon: icon, tittle : tittle, number: number, info : info}) {
    return(
        <div>
        <Card className="w-96 h-37 m-5">
          <h3 className="text-muted-foreground font-bold p-1 mt-0 text-2xl ml-4 font-sans">{tittle}</h3>
          <h3 className="font-bold ml-5  text-3xl ">{number}</h3>
          <h3 className="text-muted-foreground ml-4 mt-0 text-sm font-sans bottom-">{info}</h3>
          <div className="bottom-auto absolute ">
            <Card className="h-12 w-12 ml-76 bg-blue-100 ">{icon}</Card>
          </div>
          
        </Card>
      </div>
    )
}
export default CardInfo;