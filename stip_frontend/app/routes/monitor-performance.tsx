import {useEffect, useState} from "react"
import type { Route } from "../../.react-router/types/app/+types/root";
import MetricsListView from "~/components/MetricsListView";
import { ML_API_URL } from "~/config/api";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Monitor Model Performance" },
        { name: "description", content: "Monitor model performance" },
    ];
}

export default function MonitorPerformancePage() {
    // Declare a list to store the model along with a function "setModels" that updates the state of this list
    const [modelStats, setModelStats] = useState<any[]>([]);
    // Initialising a variable for loading in order to show the user that frontend is waiting for a response
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(()=> {
        // Function that sends a request to the GET all endpoint within backed to fetch all the pre-existing models within the database
        async function fetchModels() {
            // Show the user a loading statement while requesting the backend
            setLoading(true);
            setError("");

            try {
                // Send an asynchronous request to the backend
                const res = await fetch(`${ML_API_URL}/models/`);
                // Store the JSON response within a const
                const data = await res.json();
                setModelStats(data);
            } catch (err: any) {
                setError("Failed to fetch models");
            } finally {
                // Set the loading statement to false since the requested data has arrived
                setLoading(false);
            }
        }
        fetchModels();
    }, []);

    return (
        <div style={{ textAlign: "center", marginTop: "50px", fontFamily: "'Kind Sans', sans-serif" }}>
            <h1>Monitor Model Performance</h1>
            {loading 
                ?<p>Loading....</p> 
                : <MetricsListView modelStats={modelStats}/>
            }
        </div>
    );
}