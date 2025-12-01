import {useEffect, useState} from "react"
import type { Route } from "../../.react-router/types/app/+types/root";
import MetricsListView from "~/components/MetricsListView";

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

    useEffect(()=> {
        // Send a request to get all the ml models from the backend
        async function fetchModelStats(){
            try{
                // Sending a request to the GET endpoint URL
                const res = await fetch("http://localhost:8000/api/models/");
                // Waiting for a JSON response from the backend
                const data = await res.json();
                // Update the state of the models list with data received from the backend
                setModelStats(data);
            }catch(error){
                console.error('Error Fetching', error);
            }finally{
                // Only if the models list receives data shall the loading display stop
                    setLoading(false);
            }
        }
        fetchModelStats();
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
