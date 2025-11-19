import type { Route } from "../+types/root"; // or "./+types/home" depending on template

export function meta({}: Route.MetaArgs) {
  return [
    { title: "STIP – Home" },
    {
      name: "description",
      content: "Public transport delay prediction for Stockholm.",
    },
  ];
}

export default function Home() {
  return (
    <div>
      <h1>
        STIP - Stockholm Transit Intelligence Platform
      </h1>
      <p>
        This app predicts delays for Stockholm public transport using
        real-time and historical data.
      </p>
        <img
            src="/placeholder_logo.png"
            alt="STIP placeholder logo"
            width={260}
        />
    </div>
  );
}
