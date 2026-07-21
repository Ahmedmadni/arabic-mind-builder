import { createFileRoute } from "@tanstack/react-router";
import { PlayPage } from "../screens/PlayPage";

export const Route = createFileRoute("/play/$id")({
  component: PlayPage,
});
