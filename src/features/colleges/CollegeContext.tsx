import type { CatalogCollege } from "../exams/catalog";
import { label } from "../explorer/labels";

export function CollegeContext({
	college,
}: {
	college: Pick<CatalogCollege, "type" | "city" | "region">;
}) {
	const location = [college.city, college.region].filter(Boolean).join(", ");
	if (!college.type && !location) return null;
	return (
		<span className="college-context">
			{college.type && (
				<span className="entity-tag" data-entity={college.type}>
					{label(college.type)}
				</span>
			)}
			{location && <span>{location}</span>}
		</span>
	);
}
