import { createFileRoute, Outlet } from "@tanstack/react-router";
import { getExamPage } from "../features/exams/exam-page";

export const Route = createFileRoute("/exams/$exam")({
	staleTime: Infinity,
	preloadStaleTime: Infinity,
	loader: ({ params }) => getExamPage({ data: params }),
	component: Outlet,
});
