const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function requiredText(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Enter ' + label + '.');
  return value.trim();
}

export function optionalText(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return requiredText(value, label);
}

export function httpsUrl(value: unknown, label: string): string {
  const text = requiredText(value, label);
  if (/[\s\x00-\x1f\x7f]/.test(text) || text.includes('\\')) {
    throw new Error('Enter ' + label + ' as a valid HTTPS URL without embedded credentials.');
  }
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) throw new Error();
    return text;
  } catch {
    throw new Error('Enter ' + label + ' as a valid HTTPS URL without embedded credentials.');
  }
}

export function optionalUrl(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return httpsUrl(value, label);
}

export function taskReference(value: unknown): string {
  const id = requiredText(value, 'the original task ID');
  if (/\s/.test(id)) throw new Error('Enter the original task ID without spaces.');
  return id;
}

export function sameReference(a: string, b: string): boolean {
  return UUID.test(a) && UUID.test(b) ? a.toLowerCase() === b.toLowerCase() : a === b;
}

export function references(value: unknown): string[] {
  const text = requiredText(value, 'a JSON array of task IDs');
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error('Enter task IDs as a JSON array.'); }
  if (!Array.isArray(parsed) || !parsed.length) throw new Error('Enter at least one task ID in a JSON array.');
  const ids = parsed.map(taskReference);
  if (ids.some((id, i) => ids.slice(0, i).some((other) => sameReference(id, other)))) {
    throw new Error('Each task ID must appear only once.');
  }
  return ids;
}

type VideoOptions = {
  aspect_ratio?: unknown;
  end_image_url?: unknown;
  callback_url?: unknown;
  loop?: unknown;
  enhancement?: unknown;
};

function booleanOption(value: unknown, fallback: boolean, label: string): boolean {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'boolean') throw new Error('Choose true or false for ' + label + '.');
  return value;
}

export function videoOptions(props: VideoOptions): Record<string, unknown> {
  const result: Record<string, unknown> = {
    loop: booleanOption(props.loop, false, 'loop'),
    enhancement: booleanOption(props.enhancement, true, 'prompt enhancement'),
  };
  const aspect = optionalText(props.aspect_ratio, 'the aspect ratio');
  const end = optionalUrl(props.end_image_url, 'the end image');
  const callback = optionalUrl(props.callback_url, 'the callback');
  if (aspect) result.aspect_ratio = aspect;
  if (end) result.end_image_url = end;
  if (callback) result.callback_url = callback;
  return result;
}
