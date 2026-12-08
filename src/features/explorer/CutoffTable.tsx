import { Link } from "@tanstack/react-router";
import {
	type ColumnDef,
	flexRender,
	getCoreRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { CutoffValue } from "./CutoffValue";
import type { CutoffRow } from "./explorer.server";
import { label } from "./labels";

export function CutoffTable({
	rows,
	exam,
	pending,
}: {
	rows: CutoffRow[];
	exam: string;
	pending: boolean;
}) {
	const columns: ColumnDef<CutoffRow>[] = [
		{
			id: "institution",
			header: "Institution",
			cell: ({ row: { original: row } }) => (
				<>
					<Link
						className="record-link"
						to="/inst/$institution"
						params={{ institution: row.institution_slug }}
						search={{ exam }}
					>
						{row.institution_name}
					</Link>
					{row.institution_type && (
						<span className="cell-note">
							<span className="entity-tag" data-entity={row.institution_type}>
								{label(row.institution_type)}
							</span>
						</span>
					)}
				</>
			),
		},
		{
			id: "programme",
			header: "Programme",
			cell: ({ row: { original: row } }) => (
				<Link
					className="record-link"
					to="/inst/$institution/$programme"
					params={{
						institution: row.institution_slug,
						programme: row.programme_slug,
					}}
					search={{ exam }}
				>
					{row.programme_name}
				</Link>
			),
		},
		{
			id: "dataset",
			header: "Dataset",
			cell: ({ row: { original: row } }) => (
				<>
					<span className="entity-tag" data-entity={row.examination_slug}>
						{row.examination_name}
					</span>
					<span className="cell-note">
						{row.counselling_name} {row.admission_year} · {row.round_label}
					</span>
					{row.track_key !== "main" && (
						<span className="cell-note">{label(row.track_key)}</span>
					)}
				</>
			),
		},
		{
			id: "seat",
			header: "Seat pool",
			cell: ({ row: { original: row } }) => {
				const pool = [row.category, row.quota, row.pwd_status].filter(
					(value) => value !== null,
				);
				return (
					<>
						{pool.length ? pool.map(label).join(" · ") : "—"}
						{row.gender_pool && (
							<span className="cell-note">{label(row.gender_pool)}</span>
						)}
					</>
				);
			},
		},
		{
			id: "opening",
			header: "Opening",
			cell: ({ row: { original: row } }) => (
				<CutoffValue
					value={row.opening_value}
					rankList={row.opening_rank_list}
					kind={row.cutoff_kind}
					scale={row.max_marks}
				/>
			),
		},
		{
			id: "closing",
			header: "Closing",
			cell: ({ row: { original: row } }) => (
				<CutoffValue
					value={row.closing_value}
					rankList={row.closing_rank_list}
					kind={row.cutoff_kind}
					scale={row.max_marks}
				/>
			),
		},
		{
			id: "source",
			header: "Source",
			cell: ({ row: { original: row } }) => (
				<a
					href={row.source_url}
					data-official-source
					target="_blank"
					rel="noreferrer"
					title={row.source_locator ?? undefined}
					aria-label={`${row.source_label} (opens in a new tab)`}
				>
					Official
				</a>
			),
		},
	];

	const table = useReactTable({
		data: rows,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getRowId: (row) => row.cutoff_id,
	});

	return (
		<>
			<p className="table-hint">Scroll the table to see more columns.</p>
			<section
				className="table-scroll"
				data-scroll-restoration-id="cutoff-results"
				// biome-ignore lint/a11y/noNoninteractiveTabindex: The overflow region needs keyboard scrolling.
				tabIndex={0}
				aria-label="Cutoff results table"
				aria-busy={pending}
			>
				<table className="cutoff-table">
					<caption className="sr-only">
						Historical admission cutoff records
					</caption>
					<thead>
						{table.getHeaderGroups().map((group) => (
							<tr key={group.id}>
								{group.headers.map((header) => (
									<th
										key={header.id}
										scope="col"
										data-column={header.column.id}
									>
										{flexRender(
											header.column.columnDef.header,
											header.getContext(),
										)}
									</th>
								))}
							</tr>
						))}
					</thead>
					<tbody>
						{table.getRowModel().rows.map((row) => (
							<tr key={row.id}>
								{row.getVisibleCells().map((cell) => (
									<td key={cell.id} data-column={cell.column.id}>
										{flexRender(cell.column.columnDef.cell, cell.getContext())}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</section>
		</>
	);
}
