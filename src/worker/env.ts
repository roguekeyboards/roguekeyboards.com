/** `vars` and bindings from wrangler.jsonc, then secrets, which are optional because one may not be set yet. */
export interface Env {
	TRELLO_LIST_ID: string;
	TRELLO_DO_NOT_STREAM_LABEL_ID: string;
	TRELLO_HAS_BATTERY_LABEL_ID: string;
	DISCORD_PUBLIC_KEY: string;

	/** Remembers whether requests are open. */
	REQUESTS_KV: {
		get(key: string): Promise<string | null>;
		put(key: string, value: string): Promise<void>;
	};

	TURNSTILE_SECRET?: string;
	TRELLO_KEY?: string;
	TRELLO_TOKEN?: string;
	DISCORD_WEBHOOK_URL?: string;
	/** The Discord user who can use the button. */
	DISCORD_OWNER_ID?: string;
}
