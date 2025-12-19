import { useEffect, useState } from "react";
import type { Route } from "../../.react-router/types/app/+types/root";
import { Button, Card, StatusBadge } from "~/components/ui";
import { FiCpu, FiArrowLeft, FiRefreshCw } from "react-icons/fi";
import { Link } from "react-router-dom";
import ListViewPattern from "../components/ListViewPattern";
import { ML_API_URL } from "../config/api";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Available Models" },
        { name: "description", content: "View all available ML models" },
    ];
}

type Model = {
    id: number;
    name: string;
    current_version: {
        version: string;
        created_at: string;
        metrics?: {
            regression?: { tolerance_accuracy: number };
            classification?: { accuracy: number };
        };
    };
    is_active: boolean;
};

export default function AvailableModelsPage() {
    const [models, setModels] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const ML_URL = `${ML_API_URL}/models/`;
    async function fetchModels() {
        setLoading(true);
        setError("");

        try {
            const res = await fetch(ML_URL);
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

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100 py-8">
            <div className="max-w-5xl mx-auto px-4 sm:px-6">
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
                        <FiCpu className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-blue-600">Available Models</h1>
                        <p className="text-gray-500">View and manage all deployed ML models</p>
                    </div>
                </div>

                {/* Error State */}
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

                {/* Loading State */}
                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
                    </div>
                ) : models.length === 0 ? (
                    <Card padding="lg" className="text-center">
                        <p className="text-gray-500">No models found</p>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        {models.map((model, index) => (
                            <Card key={model.id} padding="lg">
                                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                    <div className="flex items-start gap-4">
                                        <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                                            <FiRefreshCw className="w-5 h-5 text-blue-500" />
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-blue-600">
                                                {model.name} v{model.current_version?.version || "1.0"}
                                            </h4>
                                            <p className="text-sm text-gray-500">
                                                Last trained:{" "}
                                                {model.current_version?.created_at
                                                    ? new Date(model.current_version.created_at).toLocaleDateString()
                                                    : "Unknown"}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 lg:gap-8">
                                        <div className="text-left">
                                            <p className="text-xs text-gray-500 uppercase tracking-wide">Accuracy</p>
                                            <p className="text-lg font-semibold text-blue-600">
                                                {model.current_version?.metrics?.regression?.tolerance_accuracy
                                                    ? `${(model.current_version.metrics.regression.tolerance_accuracy * 100).toFixed(1)}%`
                                                    : model.current_version?.metrics?.classification?.accuracy
                                                        ? `${(model.current_version.metrics.classification.accuracy * 100).toFixed(1)}%`
                                                        : "N/A"}
                                            </p>
                                        </div>
                                        <div className="text-left">
                                            <p className="text-xs text-gray-500 uppercase tracking-wide">Version</p>
                                            <p className="text-lg font-semibold text-gray-700">
                                                {model.current_version?.version || "1.0"}
                                            </p>
                                        </div>
                                        <StatusBadge status={model.is_active ? "active" : "inactive"} />
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
