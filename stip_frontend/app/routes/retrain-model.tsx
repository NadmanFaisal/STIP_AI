import {useEffect, useState} from "react"
import type { Route } from "../../.react-router/types/app/+types/root";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Re-train Model" },
        { name: "description", content: "Re-train the model" },
    ];
}

export default function RetrainModelPage() {

    const [modelStats, setModelStats] = useState<any[]>([]);

    const [loading, setLoading] = useState(true);

    useEffect(()=> {

        async function fetchModelStats(){
            try{
                const res = await fetch("http://localhost:8000/api/models/");
                const data = await res.json();
                setModelStats(data);
            }catch(error){
                console.error('Error Fetching', error);
            }finally{
                    setLoading(false);
            }
        }
        fetchModelStats();
    }, []);

    return (
        <div style={{ textAlign: "center", marginTop: "50px", fontFamily: "'Kind Sans', sans-serif" }}>
            <h1>Re-train Model</h1>
        </div>
    );
}
