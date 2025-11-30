import type { Route } from "../../.react-router/types/app/+types/root";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Re-train Model" },
        { name: "description", content: "Re-train the model" },
    ];
}

export default function RetrainModelPage() {
    return (
        <div style={{ textAlign: "center", marginTop: "50px", fontFamily: "'Kind Sans', sans-serif" }}>
            <h1>Re-train Model</h1>
        </div>
    );
}
