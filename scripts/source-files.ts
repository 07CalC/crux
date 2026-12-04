import { createHash, randomBytes } from "node:crypto";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export function checksum(content: string) {
	return createHash("sha256").update(content).digest("hex");
}

export async function writeAtomic(path: string, content: string) {
	await mkdir(dirname(path), { recursive: true });
	const temporary = `${path}.${randomBytes(8).toString("hex")}.tmp`;
	try {
		await writeFile(temporary, content, { flag: "wx" });
		await rename(temporary, path);
	} finally {
		await rm(temporary, { force: true });
	}
}

export function encodeCsv(rows: string[][]) {
	return `${rows.map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(",")).join("\r\n")}\r\n`;
}

export function decodeCsv(content: string): string[][] {
	const rows: string[][] = [];
	const cell = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/y;
	let row: string[] = [];
	let cursor = 0;
	while (
		cursor < content.length ||
		(cursor === content.length && content.endsWith(","))
	) {
		cell.lastIndex = cursor;
		const match = cell.exec(content);
		if (!match) throw new Error(`Invalid CSV at character ${cursor + 1}`);
		row.push(match[1]?.replaceAll('""', '"') ?? match[2]);
		cursor = cell.lastIndex;
		if (match[3] !== ",") {
			rows.push(row);
			row = [];
		}
		if (!match[3]) break;
	}
	return rows;
}
