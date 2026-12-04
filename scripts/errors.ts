export function describeError(error: unknown): string {
	if (!(error instanceof Error)) return String(error);
	if (error.cause === undefined) return error.message;
	return `${error.message}: ${describeError(error.cause)}`;
}
