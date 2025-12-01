import { useState, useEffect } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";
import "../styles/admin.css";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Re-train Model" },
        { name: "description", content: "Re-train the model" },
    ];
}

export default function RetrainModelPage() {
    // Constant to store the list of all the models
    const [models, setModels] = useState<any[]>([]);
    // Constant that store that state of is loading. Important for showing the user a loading screen when processing request
    const [loading, setLoading] = useState(true);
    // Constant that stores the error
    const [error, setError] = useState("");
    // Constant that store the re-trained models details EXECPT FOR name
    const [retrainedModel, setRetrainedModel] = useState<any | null>(null);
    // Constant that stores the re-trained models name
    const [retrainedModelName, setRetrainedModelName] = useState<any | null>(null);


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


    useEffect(() => {
        fetchModels();
    }, []);

    // A method that re-train a specific model of choice, require the model to be passed as an arguement
    async function handleRetrain(model: any) {
        // Show the user a loading statement while requesting the backend
        setLoading(true);
        setError("");

        try {
            // The payload is the models names
            const payload = { name: model.name };
            // Save the models name within a const called "retrainedModelName"
            setRetrainedModelName(model.name)
            // Send a POST request to the backend server to create a new re-trained version of the model
            const res = await fetch(
                `http://localhost:8000/api/models/${model.id}/retrain/`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                }
            );

            if (!res.ok) {
                throw new Error(`Backend error: ${res.status}`);
            }

            const data = await res.json();
            // Save the retrained model's info within a const called "retrainedModel"
            setRetrainedModel(data);

            // Fetch the models again after retraining in-order to refresh the frontend
            await fetchModels();
        } catch (err: any) {
            setError(err.message);
        } finally {
            // Set loading to false since the response has arrived
            setLoading(false);
        }
    }

    
    return (
        <div
            style={{
                textAlign: "center",
                marginTop: "50px",
                fontFamily: "'Kind Sans', sans-serif",
            }}
        >
            <h1>Re-train Model</h1>

            {loading && <p>Loading or Re-training in progress...</p>}
            {error && <p style={{ color: "red" }}>{error}</p>}

            
            {retrainedModel && (
                <div style={{ marginBottom: "20px" }}>
                    <h3>Model Successfully Re-trained</h3>
                    <p><b>Name:</b> {retrainedModelName}</p>
                    <p><b>Version:</b> {retrainedModel.version}</p>
                </div>
            )}

            
            <div>

                {models.length === 0 && !loading && <p>No models found</p>}

                {models.map((m) => (
                    <p key={m.id}>
                        <b>Model Name:</b> {m.name},{" "}
                        <b>Version:</b> {m.current_version.version},{" "}
                        <b>Created:</b> {m.current_version.created_at}
                        <br />

                        <button 
                            className="admin-button"
                            onClick={() => handleRetrain(m)}
                            disabled={loading}
                            style={{ marginTop: "10px" }}
                        >
                            {loading ? "Retraining..." : "Re-train Model"}
                        </button>
                    </p>
                ))}
            </div>
        </div>
    );
}
