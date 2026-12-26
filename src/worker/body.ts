/** The body as text, or undefined once it passes the limit. Content-Length can't be relied on. */
export async function readBody(request: Request, limit: number): Promise<string | undefined> {
	const decoder = new TextDecoder();
	let size = 0;
	let body = '';
	const reader = request.body?.getReader();
	while (reader) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > limit) {
			await reader.cancel();
			return undefined;
		}
		body += decoder.decode(value, { stream: true });
	}
	return body + decoder.decode();
}
