import { createFileRoute, redirect } from "@tanstack/react-router";
import { catalogSearch } from "../features/exams/catalog-search";

export const Route = createFileRoute("/cnsls/$counselling/$year")({
	validateSearch: catalogSearch,
	beforeLoad: ({ params: { counselling, year }, search }) => {
		throw redirect({
			to: "/cnsls/$counselling",
			params: { counselling },
			search,
			hash: `admission-year-${year}`,
			statusCode: 308,
		});
	},
});
