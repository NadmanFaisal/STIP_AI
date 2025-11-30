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

    useEffect(()=> {
        // Send a request to get all the ml models from the backend
        async function fetchModel(){
            try{
                // Sending a request to the GET endpoint URL
                const res = await fetch("http://localhost:8000/api/models");
                // Waiting for a JSON response from the backend
                const data = await res.json();
                // Update the state of the models list with data received from the backend
                setModels(data);
            }catch(error){
                console.error('Error Fetching', error);
            }finally{
                // Only if the models list receives data shall the loading display stop
                if(models.length > 0){
                    setLoading(false);
                }
            }
        }
        fetchModel();
    }, []);
    
    return (
        <div style={{ textAlign: "center", marginTop: "50px", fontFamily: "'Kind Sans', sans-serif" }}>
            <h1>Available Models</h1>
            
            {loading 
                ?<p>Loading....</p> 
                : <ListViewPattern />
            }
            
        </div>
    );
}
    
