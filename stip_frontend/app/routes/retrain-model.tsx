import { useState, useEffect } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";
import "../styles/admin.css";
import { ML_API_URL } from "../config/api";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Re-train Model" },
        { name: "description", content: "Re-train the model" },
    ];
}

export default function RetrainModelPage() {
    const [models, setModels] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retrainedModel, setRetrainedModel] = useState<any | null>(null);
    const [retrainedModelName, setRetrainedModelName] = useState<any | null>(null);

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

    useEffect(() => {
        fetchModels();
    }, []);

    async function handleRetrain(model: any) {
        setLoading(true);
        setError("");

        try {
            const payload = { name: model.name };
            setRetrainedModelName(model.name)
            const res = await fetch(
                `${ML_API_URL}/models/${model.id}/retrain/`,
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
            setRetrainedModel(data);

            await fetchModels();
        } catch (err: any) {
            setError(err.message);
        } finally {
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
                        <b>Version:</b> {m.current_version?.version ?? "No version"},{" "}
                        <b>Created:</b> {m.current_version?.created_at ?? m.created_at}
                        <br />

                        <button 
                            className="admin-button"
                            onClick={() => handleRetrain(m)}
                            disabled={loading || !m.current_version}
                            style={{ marginTop: "10px" }}
                        >
                            {loading ? "Retraining..." : (m.current_version ? "Re-train Model" : "No version to retrain")}
                        </button>
                    </p>
                ))}
            </div>
        </div>
    );
}