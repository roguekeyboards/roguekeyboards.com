/** `vars` from wrangler.jsonc, then secrets, which are optional because one may not be set yet. */
export interface Env {
	TRELLO_LIST_ID: string;
	TRELLO_DO_NOT_STREAM_LABEL_ID: string;
	TRELLO_HAS_BATTERY_LABEL_ID: string;

	TURNSTILE_SECRET?: string;
	TRELLO_KEY?: string;
	TRELLO_TOKEN?: string;
}
