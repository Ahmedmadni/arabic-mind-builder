import { createFileRoute } from "@tanstack/react-router";
import { Home } from "../screens/Home";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Brainy — تمارين الذاكرة والتركيز" },
      {
        name: "description",
        content: "ابدأ تدريبك الذهني بتمارين قصيرة لتقوية الذاكرة والانتباه وسرعة التفكير.",
      },
      { property: "og:title", content: "Brainy — تمارين الذاكرة والتركيز" },
      {
        property: "og:description",
        content: "ابدأ تدريبك الذهني بتمارين قصيرة لتقوية الذاكرة والانتباه وسرعة التفكير.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});
