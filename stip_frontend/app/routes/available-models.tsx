import {useEffect, useState} from "react"
import type { Route } from "../../.react-router/types/app/+types/root";
import ListViewPattern from "../components/ListViewPattern";
import { ML_API_URL } from "../config/api";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Available Models" },
        { name: "description", content: "Show all available models" },
    ];
}

export default function AvailableModelsPage() {
    const [models, setModels] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(()=> {
        async function fetchModels() {
            setLoading(true);
            setError("");

            try {
                const res = await fetch(`${ML_API_URL}/models/`);
                const data = await res.json();
                setModels(data);
            } catch (err: any) {
                setError("Failed to fetch models");
            } finally {
                setLoading(false);
            }
        }
        fetchModels();
    }, []);
    
    return (
        <div style={{ textAlign: "center", marginTop: "50px", fontFamily: "'Kind Sans', sans-serif" }}>
            <h1>Available Models</h1>
            {loading 
                ?<p>Loading....</p> 
                : <ListViewPattern models={models}/>
            }
        </div>
    );
}