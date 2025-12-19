import { useState, useEffect } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";
import { Button, Card } from "~/components/ui";
import { FiRefreshCw, FiArrowLeft, FiCheck } from "react-icons/fi";
import { Link } from "react-router-dom";
import { ML_API_URL } from "../config/api";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Re-train Model" },
        { name: "description", content: "Re-train the model" },
    ];
}

type Model = {
    id: number;
    name: string;
    current_version: {
        version: string;
        created_at: string;
    };
};

export default function RetrainModelPage() {
    const [models, setModels] = useState<Model[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retrainedModel, setRetrainedModel] = useState<any | null>(null);
    const [retrainedModelName, setRetrainedModelName] = useState<string | null>(null);
    const [retrainLoading, setRetrainLoading] = useState<number | null>(null);
    const ML_URL = `${ML_API_URL}/models/`
    async function fetchModels() {
        setLoading(true);
        setError("");

        try {
            const res = await fetch(ML_URL);
            const data = await res.json();
            setModels(data);
        } catch (err) {
            setError("Failed to load models. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchModels();
    }, []);

    async function handleRetrain(model: Model) {
        setRetrainLoading(model.id);
        setError("");
        setRetrainedModel(null);

        try {
            const payload = { name: model.name };
            setRetrainedModelName(model.name)
            const res = await fetch(
                `${ML_API_URL}/models/${model.id}/retrain/`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: model.name }),
                }
            );

            if (!res.ok) {
                throw new Error("Training failed. Please check your connection and try again.");
            }

            const data = await res.json();
            setRetrainedModel(data);
            setRetrainedModelName(model.name);

            await fetchModels();
        } catch (err: any) {
            setError(err.message || "Failed to retrain model. Please try again.");
        } finally {
            setRetrainLoading(null);
        }
    }

    async function handleSetActive(model: Model) {
        try {
            const res = await fetch(`${ML_API_URL}/load-model/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: model.name }),
            });

            if (!res.ok) throw new Error("Failed to set model as active");

            await fetchModels(); // Refresh the list
        } catch (err: any) {
            setError(err.message || "Failed to set model as active");
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100 py-8">
            <div className="max-w-4xl mx-auto px-4 sm:px-6">
                {/* Back Link */}
                <Link
                    to="/admin"
                    className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6 transition-colors"
                >
                    <FiArrowLeft className="w-4 h-4" />
                    Back to Dashboard
                </Link>
                {/* Header */}
                <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                        <FiRefreshCw className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-blue-600">Re-train Model</h1>
                        <p className="text-gray-500">Select a model to retrain with latest data</p>
                    </div>
                </div>
                {/* Success Message */}
                {retrainedModel && (
                    <Card padding="lg" className="mb-6 border-green-200 bg-green-50">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                                <FiCheck className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-green-800">Model Successfully Re-trained</h3>
                                <p className="text-sm text-green-700 mt-1">
                                    <span className="font-medium">Name:</span> {retrainedModelName}
                                </p>
                                <p className="text-sm text-green-700">
                                    <span className="font-medium">New Version:</span> {retrainedModel.version}
                                </p>
                            </div>
                        </div>
                    </Card>
                )}

                {/* Error Message */}
                {error && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-xl mb-6">
                        <p className="text-red-600">{error}</p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-2"
                            onClick={fetchModels}
                        >
                            Retry
                        </Button>
                    </div>
                )}

                {/* Models Grid */}
                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
                    </div>
                ) : models.length === 0 ? (
                    <Card padding="lg" className="text-center">
                        <p className="text-gray-500">No models found</p>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {models.map((m) => (
                            <Card key={m.id} padding="lg">
                                <div className="flex items-start gap-4 mb-4">
                                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                                        <FiRefreshCw className="w-5 h-5 text-blue-500" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-semibold text-blue-600">{m.name}</h4>
                                        <p className="text-sm text-gray-500">
                                            Version: {m.current_version?.version || "1.0"}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            Created:{" "}
                                            {m.current_version?.created_at
                                                ? new Date(m.current_version.created_at).toLocaleDateString()
                                                : "Unknown"}
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    fullWidth
                                    loading={retrainLoading === m.id}
                                    onClick={() => handleRetrain(m)}
                                    leftIcon={<FiRefreshCw className="w-4 h-4" />}
                                >
                                    {retrainLoading === m.id ? "Retraining..." : "Re-train Model"}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => handleSetActive(m)}
                                >
                                    Set Active
                                </Button>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}