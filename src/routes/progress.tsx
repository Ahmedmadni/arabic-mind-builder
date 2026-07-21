import { createFileRoute } from "@tanstack/react-router";
import { Progress } from "../screens/Progress";

export const Route = createFileRoute("/progress")({
  component: Progress,
  head: () => ({
    meta: [
      { title: "لوحة التقدّم — معمل التركيز" },
      {
        name: "description",
        content: "تابع تطوّر أدائك في تمارين الذاكرة والانتباه وسرعة المعالجة عبر الزمن.",
      },
    ],
  }),
});
