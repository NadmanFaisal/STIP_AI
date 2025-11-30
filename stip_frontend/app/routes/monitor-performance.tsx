import type { Route } from "../../.react-router/types/app/+types/root";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Monitor Model Performance" },
        { name: "description", content: "Monitor model performance" },
    ];
}

export default function MonitorPerformancePage() {
    return (
        <div style={{ textAlign: "center", marginTop: "50px", fontFamily: "'Kind Sans', sans-serif" }}>
            <h1>Monitor Model Performance</h1>
        </div>
    );
}
