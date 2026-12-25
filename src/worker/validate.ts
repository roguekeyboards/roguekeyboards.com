import {
	BATTERY,
	BUILD_TYPES,
	EMAIL_LIMIT,
	LONG_TEXT_LIMIT,
	LUBING,
	SERVICES,
	SIZES,
	STATES,
	STREAMING,
	SWITCH_COUNT_LIMIT,
	TEXT_LIMIT,
	questionsFor,
	type BuildRequest,
	type FieldErrors,
	type Service
} from '../lib/services.ts';

export type Validated = { ok: true; request: BuildRequest } | { ok: false; fields: FieldErrors };

type Field = keyof BuildRequest;

/** Checks every field. Answers to questions that don't apply to the chosen services are dropped. */
export function validate(input: Record<string, unknown>): Validated {
	const fields: FieldErrors = {};

	function text(field: Field, limit: number, required = false): string | undefined {
		const value = input[field] ?? '';
		if (typeof value !== 'string') {
			fields[field] = 'invalid';
			return;
		}
		const trimmed = value.trim();
		if (trimmed.length > limit) fields[field] = 'too_long';
		else if (trimmed) return trimmed;
		else if (required) fields[field] = 'required';
	}

	// Collapsing whitespace keeps an answer on its own line of the card.
	const line = (field: Field, required = false, limit = TEXT_LIMIT) =>
		text(field, limit, required)?.replace(/\s+/g, ' ');

	function choice<T extends object>(field: Field, choices: T): keyof T | undefined {
		const value = input[field] ?? '';
		if (value === '') fields[field] = 'required';
		else if (typeof value === 'string' && Object.hasOwn(choices, value)) return value as keyof T;
		else fields[field] = 'invalid';
	}

	function serviceList(): Service[] {
		const value = input.services ?? [];
		if (
			!Array.isArray(value) ||
			!value.every((s) => typeof s === 'string' && Object.hasOwn(SERVICES, s))
		) {
			fields.services = 'invalid';
			return [];
		}
		if (value.length === 0) fields.services = 'required';
		return (Object.keys(SERVICES) as Service[]).filter((service) => value.includes(service));
	}

	function switches(): number | undefined {
		const value = input.switchCount ?? '';
		if (value === '') return;
		if (
			typeof value === 'number' &&
			Number.isInteger(value) &&
			value > 0 &&
			value <= SWITCH_COUNT_LIMIT
		) {
			return value;
		}
		fields.switchCount = 'invalid';
	}

	const services = serviceList();
	const asks = questionsFor(services);
	const streaming = choice('streaming', STREAMING);

	const request = {
		name: line('name', true),
		email: line('email', true, EMAIL_LIMIT),
		discord: line('discord'),
		state: choice('state', STATES),
		zip: line('zip', true),
		services,
		buildType: asks.buildType ? choice('buildType', BUILD_TYPES) : undefined,
		size: asks.size ? choice('size', SIZES) : undefined,
		board: line('board'),
		switchCount: switches(),
		lubing: asks.lubing ? choice('lubing', LUBING) : undefined,
		partsOwned: text('partsOwned', LONG_TEXT_LIMIT),
		partsToBuy: text('partsToBuy', LONG_TEXT_LIMIT),
		budget: line('budget'),
		faults: asks.faults ? text('faults', LONG_TEXT_LIMIT, true) : undefined,
		battery: choice('battery', BATTERY),
		streaming,
		streamName: streaming === 'no' ? undefined : line('streamName'),
		notes: text('notes', LONG_TEXT_LIMIT)
	};

	if (request.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(request.email)) fields.email = 'invalid';
	if (request.zip && !/^\d{5}$/.test(request.zip)) fields.zip = 'invalid';

	return Object.keys(fields).length > 0
		? { ok: false, fields }
		: { ok: true, request: request as BuildRequest };
}
