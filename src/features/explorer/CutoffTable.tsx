import { Link } from "@tanstack/react-router";
import {
	type ColumnDef,
	flexRender,
	getCoreRowModel,
	type Row,
	useReactTable,
	type VisibilityState,
} from "@tanstack/react-table";
import { BookmarkButton } from "../bookmarks/BookmarkButton";
import { CutoffValue } from "./CutoffValue";
import type { CutoffRow } from "./explorer.server";
import { label } from "./labels";

export function CutoffTable({
	rows,
	exam,
	pending,
	columnVisibility,
	fullTable,
}: {
	rows: CutoffRow[];
	exam: string;
	pending: boolean;
	columnVisibility: VisibilityState;
	fullTable: boolean;
}) {
	const columns: ColumnDef<CutoffRow>[] = [
		{
			id: "bookmark",
			header: () => <span className="sr-only">Bookmark</span>,
			enableHiding: false,
			cell: ({ row }) => <BookmarkButton bookmark={row.original} />,
		},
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
		state: { columnVisibility },
		getCoreRowModel: getCoreRowModel(),
		getRowId: (row) => row.cutoff_id,
	});
	const hiddenDetails = detailColumns.filter(
		([id]) => columnVisibility[id] === false,
	);

	return (
		<div className="cutoff-results-views" data-full-table={fullTable}>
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
										{cell.column.id === "programme" &&
											hiddenDetails.length > 0 && (
												<CutoffDetails row={row} columns={hiddenDetails} />
											)}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</section>
			<ul
				className="cutoff-compact"
				aria-label="Cutoff results"
				aria-busy={pending}
			>
				{table.getRowModel().rows.map((row) => (
					<li key={row.id}>
						<div className="cutoff-compact-primary">
							<div className="cutoff-compact-name">
								{renderColumn(row, "institution")}
								{renderColumn(row, "programme")}
							</div>
							<div className="cutoff-compact-value">
								<span className="cell-note">Closing cutoff</span>
								{renderColumn(row, "closing")}
								{renderColumn(row, "bookmark")}
							</div>
						</div>
						<CutoffDetails row={row} columns={detailColumns} />
					</li>
				))}
			</ul>
		</div>
	);
}

const detailColumns = [
	["dataset", "Dataset"],
	["seat", "Seat pool"],
	["opening", "Opening cutoff"],
	["source", "Source"],
] as const;

function renderColumn(row: Row<CutoffRow>, id: string) {
	const cell = row.getAllCells().find((cell) => cell.column.id === id);
	return cell
		? flexRender(cell.column.columnDef.cell, cell.getContext())
		: null;
}

function CutoffDetails({
	row,
	columns,
}: {
	row: Row<CutoffRow>;
	columns: readonly (typeof detailColumns)[number][];
}) {
	return (
		<details className="cutoff-row-details">
			<summary>Cutoff details</summary>
			<dl>
				{columns.map(([id, label]) => (
					<div key={id}>
						<dt>{label}</dt>
						<dd>{renderColumn(row, id)}</dd>
					</div>
				))}
			</dl>
		</details>
	);
}
