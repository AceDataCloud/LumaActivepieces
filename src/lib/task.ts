import { post, record } from './client';
import { httpsUrl, references, sameReference, taskReference } from './contracts';

function empty(reference: string) {
  return {
    status: 'unresolved', reference, task_id: '', trace_id: '', video_id: '',
    video_url: '', thumbnail_url: '', video_width: null as number | null,
    video_height: null as number | null, error_code: '',
  };
}

function optionalString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function dimension(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

export function submission(value: unknown) {
  const submitted = record(value);
  if (submitted.success === false || submitted.error) {
    throw new Error('The task was not accepted. Check request history before resubmitting.');
  }
  let id: string;
  try { id = taskReference(submitted.task_id); }
  catch { throw new Error('No usable task ID was returned. Check request history before resubmitting.'); }
  return { task_id: id, trace_id: optionalString(submitted.trace_id), status: 'submitted' };
}

export function normalizeTask(reference: string, value: unknown) {
  const envelope = record(value);
  const result = empty(reference);
  if (!Object.keys(envelope).length) return result;
  const id = taskReference(envelope.id);
  if (!sameReference(id, reference)) throw new Error('The response did not match the requested original task.');
  result.status = 'pending';
  result.task_id = id;
  result.trace_id = optionalString(envelope.trace_id);
  if (envelope.finished_at === null || envelope.finished_at === undefined) return result;
  const response = record(envelope.response);
  if (!Object.keys(response).length) throw new Error('The finished task did not return a recognizable result.');
  if (response.task_id !== undefined && !sameReference(taskReference(response.task_id), id)) {
    throw new Error('The terminal result did not match the requested original task.');
  }
  if (typeof response.trace_id === 'string' && result.trace_id && response.trace_id !== result.trace_id) {
    throw new Error('The terminal result did not match the original trace ID.');
  }
  if (response.success === false || response.error) {
    result.status = 'failed';
    const code = record(response.error).code;
    result.error_code = typeof code === 'string' && /^[A-Za-z0-9._-]{1,120}$/.test(code) ? code : 'task_failed';
    return result;
  }
  if (response.success !== true) throw new Error('The finished task did not return a recognizable success status.');
  const state = optionalString(response.state).toLowerCase();
  if (state && !['completed', 'success', 'succeeded'].includes(state)) {
    throw new Error('The finished task returned an unrecognized result state.');
  }
  result.video_url = httpsUrl(response.video_url, 'the returned video URL');
  if (response.thumbnail_url) result.thumbnail_url = httpsUrl(response.thumbnail_url, 'the returned thumbnail URL');
  result.video_id = optionalString(response.video_id);
  result.video_width = dimension(response.video_width);
  result.video_height = dimension(response.video_height);
  result.status = 'completed';
  return result;
}

export async function getExistingTask(token: string, rawReference: unknown) {
  const reference = taskReference(rawReference);
  const envelope = record(await post(token, '/luma/tasks', { action: 'retrieve', id: reference }));
  if (Array.isArray(envelope.items)) {
    if (!envelope.items.length) return empty(reference);
    if (envelope.items.length !== 1) throw new Error('The lookup returned more than one task.');
    return normalizeTask(reference, envelope.items[0]);
  }
  return normalizeTask(reference, envelope);
}

export async function getExistingTasks(token: string, rawReferences: unknown) {
  const ids = references(rawReferences);
  const envelope = record(await post(token, '/luma/tasks', { action: 'retrieve_batch', ids }));
  if (!Array.isArray(envelope.items)) throw new Error('The batch lookup did not return a task list.');
  const returned: Array<{ id: string; value: unknown }> = [];
  for (const value of envelope.items) {
    const id = taskReference(record(value).id);
    if (!ids.some((requested) => sameReference(id, requested)) ||
        returned.some((item) => sameReference(item.id, id))) {
      throw new Error('The batch response did not match the requested original tasks.');
    }
    returned.push({ id, value });
  }
  return { items: ids.map((id) => normalizeTask(id, returned.find((item) => sameReference(item.id, id))?.value)) };
}
