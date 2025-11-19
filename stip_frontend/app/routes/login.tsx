import type { Route } from "../+types/root";

export function meta({}: Route.MetaArgs) {
    return [
        { title: "STIP - Login" },
        {
            name: "description",
            content: "Log in to STIP to manage your stops and delay alerts.",
        },
    ];
}

export default function LoginPage() {

}