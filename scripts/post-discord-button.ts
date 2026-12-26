// Posts the open/close button. Run it once for each site, after setting the Discord app's
// interactions URL. See README.md.
import { switchMessage } from '../src/worker/switch.ts';

const CHANNELS: Record<string, string> = {
	beta: '1586262898978848930',
	production: '1586262881505378334'
};

const site = process.argv[2] ?? '';
const token = process.env.DISCORD_BOT_TOKEN;
if (!Object.hasOwn(CHANNELS, site) || !token) {
	console.error('Usage: DISCORD_BOT_TOKEN=... node scripts/post-discord-button.ts beta|production');
	process.exit(1);
}

const response = await fetch(`https://discord.com/api/v10/channels/${CHANNELS[site]}/messages`, {
	method: 'POST',
	headers: {
		Authorization: `Bot ${token}`,
		'Content-Type': 'application/json',
		'User-Agent': 'DiscordBot (https://roguekeyboards.com, 1.0)'
	},
	body: JSON.stringify(switchMessage('open'))
});
if (!response.ok) {
	console.error(`Discord returned ${response.status}: ${await response.text()}`);
	process.exit(1);
}
console.log(`Posted the ${site} button.`);
