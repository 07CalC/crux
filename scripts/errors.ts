export function describeError(error: unknown): string {
	if (!(error instanceof Error)) return String(error);
	if (error instanceof AggregateError) {
		return [error.message, ...error.errors.map(describeError)].join("\n");
	}
	if (error.cause === undefined) return error.message;
	return `${error.message}: ${describeError(error.cause)}`;
}
