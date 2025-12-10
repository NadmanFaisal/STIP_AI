import { useState } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";
import "../styles/admin.css";
import { TRAVEL_API_URL } from "../config/api";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Run Data Pipeline" },
        { name: "description", content: "Run the data pipeline with date range" },
    ];
}

export default function DataPipelinePage() {
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [interval, setInterval] = useState("1");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [response, setResponse] = useState<any>(null);

    async function handleRunPipeline() {
        setLoading(true);
        setError("");
        setResponse(null);

        try {
            if (!startDate || !endDate || !interval) {
                setError("Please fill in all fields");
                setLoading(false);
                return;
            }

            const url = `${ML_API_URL}/data-pipeline?start=${startDate}&end=${endDate}&interval=${interval}`;

            const res = await fetch(url, { method: "GET" });

            if (!res.ok) {
                throw new Error(`Backend error: ${res.status}`);
            }

            const data = await res.json();
            setResponse(data);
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
            <h1>Run Data Pipeline</h1>

            {loading && <p>Processing request...</p>}
            {error && <p style={{ color: "red" }}>{error}</p>}
            {response && (
                <div style={{ 
                    marginTop: "20px", 
                    padding: "15px", 
                    backgroundColor: "#f0f8ff",
                    borderRadius: "5px",
                    border: "1px solid #4a90e2"
                }}>
                    <h3 style={{ color: "#4a90e2" }}>{response.status === "info" ? "ℹ️ Information" : "✅ Success"}</h3>
                    <p><strong>Message:</strong> {response.message}</p>
                    {response.instructions && (
                        <p><strong>Instructions:</strong> {response.instructions}</p>
                    )}
                    {response.reason && (
                        <p><strong>Reason:</strong> {response.reason}</p>
                    )}
                </div>
            )}

            <div style={{ marginTop: "30px" }}>
                <div style={{ marginBottom: "15px" }}>
                    <label><b>Start Date:</b></label><br />
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="admin-input"
                    />
                </div>

                <div style={{ marginBottom: "15px" }}>
                    <label><b>End Date:</b></label><br />
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="admin-input"
                    />
                </div>

                <div style={{ marginBottom: "15px" }}>
                    <label><b>Week Interval:</b></label><br />
                    <input
                        type="number"
                        min="1"
                        value={interval}
                        onChange={(e) => setInterval(e.target.value)}
                        className="admin-input"
                    />
                </div>

                <button
                    className="admin-button"
                    onClick={handleRunPipeline}
                    disabled={loading}
                >
                    {loading ? "Running..." : "Run Pipeline"}
                </button>
            </div>
        </div>
    );
}