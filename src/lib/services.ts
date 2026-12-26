// Shared by the services page, the request form and the Worker, so they can't drift apart.

/** Turn off after the first 10 discounted jobs. Launch prices and the streaming condition disappear. */
export const LAUNCH_DISCOUNT = true;

/** In dollars. `launch` is the price while `LAUNCH_DISCOUNT` is on, where there is one. */
export const PRICES = {
	build: { small: { regular: 50, launch: 40 }, large: { regular: 60, launch: 50 } },
	desolder: { small: { regular: 35, launch: 30 }, large: { regular: 45 } },
	lube: { regular: 1, launch: 0.75 },
	lubeAndFilm: { regular: 1.35 },
	switchMinimum: { regular: 35 },
	millmax: { regular: 0.25 },
	diagnosis: { regular: 25 }
} satisfies Record<string, Price | Record<'small' | 'large', Price>>;

export interface Price {
	regular: number;
	launch?: number;
}

/** Whole dollars without cents, such as "$50", and "$0.75" otherwise. */
export function dollars(amount: number): string {
	return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

export const SERVICES = {
	build: 'Build',
	lube: 'Switch lubing',
	desolder: 'Desoldering',
	repair: 'Repair'
} as const;

export const BUILD_TYPES = {
	hotswap: 'Hot-swap',
	soldered: 'Soldered',
	millmax: 'Soldered with Mill-Max',
	unsure: 'Not sure'
} as const;

export const SIZES = {
	small: 'Up to 75%',
	large: 'TKL and larger',
	unsure: 'Not sure'
} as const;

export const LUBING = {
	none: 'None',
	lube: 'Lube',
	film: 'Lube and film'
} as const;

export const BATTERY = {
	yes: 'Yes',
	no: 'No',
	unsure: 'Not sure'
} as const;

export const STREAMING = {
	yes: "Yes, I'd love that",
	either: 'No preference, you may stream it',
	no: "No, please don't stream it"
} as const;

/** The 50 states and DC. */
export const STATES = {
	AL: 'Alabama',
	AK: 'Alaska',
	AZ: 'Arizona',
	AR: 'Arkansas',
	CA: 'California',
	CO: 'Colorado',
	CT: 'Connecticut',
	DE: 'Delaware',
	DC: 'District of Columbia',
	FL: 'Florida',
	GA: 'Georgia',
	HI: 'Hawaii',
	ID: 'Idaho',
	IL: 'Illinois',
	IN: 'Indiana',
	IA: 'Iowa',
	KS: 'Kansas',
	KY: 'Kentucky',
	LA: 'Louisiana',
	ME: 'Maine',
	MD: 'Maryland',
	MA: 'Massachusetts',
	MI: 'Michigan',
	MN: 'Minnesota',
	MS: 'Mississippi',
	MO: 'Missouri',
	MT: 'Montana',
	NE: 'Nebraska',
	NV: 'Nevada',
	NH: 'New Hampshire',
	NJ: 'New Jersey',
	NM: 'New Mexico',
	NY: 'New York',
	NC: 'North Carolina',
	ND: 'North Dakota',
	OH: 'Ohio',
	OK: 'Oklahoma',
	OR: 'Oregon',
	PA: 'Pennsylvania',
	RI: 'Rhode Island',
	SC: 'South Carolina',
	SD: 'South Dakota',
	TN: 'Tennessee',
	TX: 'Texas',
	UT: 'Utah',
	VT: 'Vermont',
	VA: 'Virginia',
	WA: 'Washington',
	WV: 'West Virginia',
	WI: 'Wisconsin',
	WY: 'Wyoming'
} as const;

export type Service = keyof typeof SERVICES;
export type BuildType = keyof typeof BUILD_TYPES;
export type Size = keyof typeof SIZES;
export type Lubing = keyof typeof LUBING;
export type Battery = keyof typeof BATTERY;
export type Streaming = keyof typeof STREAMING;
export type State = keyof typeof STATES;

/** Characters allowed. With every field full, a request still fits in the Worker's 20 KB limit. */
export const TEXT_LIMIT = 100;
export const EMAIL_LIMIT = 254;
export const LONG_TEXT_LIMIT = 1200;
export const SWITCH_COUNT_LIMIT = 1000;

/** Which of the conditional questions apply to the chosen services. Those that do are required. */
export function questionsFor(services: readonly Service[]) {
	const has = (...any: Service[]) => any.some((service) => services.includes(service));
	return {
		buildType: has('build'),
		size: has('build', 'desolder'),
		lubing: has('build', 'lube'),
		faults: has('repair')
	};
}

export interface BuildRequest {
	name: string;
	email: string;
	discord?: string;
	state: State;
	zip: string;
	services: Service[];
	buildType?: BuildType;
	size?: Size;
	board?: string;
	switchCount?: number;
	lubing?: Lubing;
	partsOwned?: string;
	partsToBuy?: string;
	budget?: string;
	faults?: string;
	battery: Battery;
	streaming: Streaming;
	streamName?: string;
	notes?: string;
}

export type FieldError = 'required' | 'invalid' | 'too_long';
export type FieldErrors = Partial<Record<keyof BuildRequest, FieldError>>;
