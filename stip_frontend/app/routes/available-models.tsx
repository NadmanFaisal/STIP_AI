import {useEffect, useState} from "react"
import type { Route } from "../../.react-router/types/app/+types/root";
import ListViewPattern from "../components/ListViewPattern";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Available Models" },
        { name: "description", content: "Show all available models" },
    ];
}

export default function AvailableModelsPage() {
    // Declare a list to store the model along with a function "setModels" that updates the state of this list
    const [models, setModels] = useState<any[]>([]);
    // Initialising a variable for loading in order to show the user that frontend is waiting for a response
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(()=> {
        // Send a request to get all the ml models from the backend
        // Function that sends a request to the GET all endpoint within backed to fetch all the pre-existing models within the database
        async function fetchModels() {
            // Show the user a loading statement while requesting the backend
            setLoading(true);
            setError("");

            try {
                // Send an asynchronous request to the backend
                const res = await fetch("http://localhost:8000/api/models/");
                // Store the JSON response within a const
                const data = await res.json();
                setModels(data);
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
            <h1>Available Models</h1>
            {loading 
                ?<p>Loading....</p> 
                : <ListViewPattern models={models}/>
            }
        </div>
    );
}
    
