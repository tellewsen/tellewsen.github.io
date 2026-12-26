// Safer UTF-8 encode/decode than raw atob/btoa
export function base64Encode(str: string): string {
	const utf8 = new TextEncoder().encode(str);
	let bin = '';
	for (const byte of utf8) bin += String.fromCharCode(byte);
	return btoa(bin);
}

export function base64Decode(str: string): string {
	const bin = atob(str);
	const bytes = Uint8Array.from(bin, (char) => char.charCodeAt(0));
	return new TextDecoder().decode(bytes);
}
