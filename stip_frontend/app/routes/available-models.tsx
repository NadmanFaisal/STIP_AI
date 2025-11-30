import type { Route } from "../../.react-router/types/app/+types/root";
import ListViewPattern from "../components/ListViewPattern";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "STIP - Available Models" },
        { name: "description", content: "Show all available models" },
    ];
}

export default function AvailableModelsPage() {
    return (
        <div style={{ textAlign: "center", marginTop: "50px", fontFamily: "'Kind Sans', sans-serif" }}>
            <h1>Available Models</h1>
            <ListViewPattern />
        </div>
    );
}
