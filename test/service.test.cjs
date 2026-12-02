const assert = require('node:assert/strict');
const test = require('node:test');
const pkg = require('../package.json');
const piece = require('..').luma;
const transport = require('../dist/src/lib/secure-http').httpClient;
const template = require('../examples/luma-quickstart.json');
const auth = { secret_text: 'offline-fixture' };
const actions = piece.actions();
const taskId = 'c823e997-ace8-422a-a59a-7480aace2d56';
const otherId = '8bf89ead-a847-4407-b641-a9ce658f5cb3';
const traceId = 'fixture-original-trace';
const task = (response, extra = {}) => ({ id: taskId, trace_id: traceId, ...extra, ...(response === undefined ? {} : { response }) });
const terminal = () => ({ success: true, task_id: taskId, state: 'completed', video_id: 'video-id',
  video_url: 'https://example.test/video.mp4', thumbnail_url: 'https://example.test/thumb.jpg',
  video_width: 1360, video_height: 752 });

test('native Piece exposes product-specific actions and a credential-free non-retrying example', () => {
  const view = piece.metadata();
  assert.equal(view.displayName, 'Luma Video');
  assert.equal(view.logoUrl, 'https://cdn.acedata.cloud/ahjfwi.png');
  assert.equal(view.minimumSupportedRelease, '0.94.0');
  assert.match(JSON.stringify(view.auth), /utm_source=activepieces/);
  assert.deepEqual(Object.keys(view.actions).sort(), ['extend_video','generate_video','get_task','get_tasks']);
  const names = [];
  for (let step = template.flows[0].trigger.nextAction; step; step = step.nextAction) {
    assert.equal(step.settings.pieceName, pkg.name);
    assert.equal(step.settings.pieceVersion, pkg.version);
    assert.equal(step.settings.input.auth, '');
    assert.equal(step.settings.errorHandlingOptions.retryOnFailure.value, false);
    names.push(step.settings.actionName);
  }
  assert.deepEqual(names, ['generate_video','get_task']);
  assert.equal(template.flows[0].trigger.nextAction.nextAction.settings.input.reference, "{{step_1['output']['task_id']}}");
});

test('one asynchronous generation supports first and last frame, options and callback', async (t) => {
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: { task_id: taskId, trace_id: traceId } }));
  const result = await actions.generate_video.run({ auth, propsValue: {
    prompt: ' A boat ', start_image_url: 'https://example.test/start.png',
    end_image_url: 'https://example.test/end.png', aspect_ratio: '9:16',
    callback_url: 'https://example.test/webhook', loop: true, enhancement: false,
  } });
  assert.deepEqual(result, { task_id: taskId, trace_id: traceId, status: 'submitted' });
  assert.equal(send.mock.callCount(), 1);
  const request = send.mock.calls[0].arguments[0];
  assert.equal(request.url, 'https://api.acedata.cloud/luma/videos');
  assert.equal(request.headers.Authorization, 'Bearer offline-fixture');
  assert.deepEqual(request.body, { action: 'generate', async: true, prompt: 'A boat', loop: true,
    enhancement: false, aspect_ratio: '9:16', end_image_url: 'https://example.test/end.png',
    callback_url: 'https://example.test/webhook', start_image_url: 'https://example.test/start.png' });
});

test('extension accepts video ID or URL and optional continuation prompt', async (t) => {
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: { task_id: taskId } }));
  await actions.extend_video.run({ auth, propsValue: { source_type: 'video_id', source: 'video-id', prompt: 'Continue' } });
  await actions.extend_video.run({ auth, propsValue: { source_type: 'video_url', source: 'https://example.test/video.mp4',
    end_image_url: 'https://example.test/end.png' } });
  assert.deepEqual(send.mock.calls[0].arguments[0].body,
    { action:'extend', async:true, video_id:'video-id', loop:false, enhancement:true, prompt:'Continue' });
  assert.deepEqual(send.mock.calls[1].arguments[0].body,
    { action:'extend', async:true, video_url:'https://example.test/video.mp4', loop:false, enhancement:true,
      end_image_url:'https://example.test/end.png' });
  assert.equal(send.mock.callCount(), 2);
});

test('invalid inputs or credentials cause no request', async (t) => {
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: { task_id: taskId } }));
  for (const propsValue of [
    { prompt:' ' },
    { prompt:'A boat', start_image_url:'http://example.test/a.png' },
    { prompt:'A boat', end_image_url:'https://user:password@example.test/a.png' },
    { prompt:'A boat', callback_url:'https://example.test/a\nb' },
    { prompt:'A boat', loop:'true' },
  ]) await assert.rejects(actions.generate_video.run({ auth, propsValue }));
  await assert.rejects(actions.extend_video.run({ auth, propsValue: {source_type:'bad',source:'x'} }));
  await assert.rejects(actions.extend_video.run({ auth, propsValue: {source_type:'video_url',source:'http://example.test/v.mp4'} }));
  await assert.rejects(actions.generate_video.run({auth:{secret_text:'Bearer fixture'}, propsValue:{prompt:'A boat'}}), /without the Bearer/);
  await assert.rejects(actions.get_tasks.run({auth, propsValue:{ids:'["same","same"]'}}), /only once/);
  assert.equal(send.mock.callCount(), 0);
});

test('the same ID moves from pending to a completed video without submitting again', async (t) => {
  const responses = [task(undefined, {finished_at:null}), task(terminal(), {finished_at:1700000000})];
  const send = t.mock.method(transport, 'sendRequest', async () => ({body:responses.shift()}));
  const pending = await actions.get_task.run({auth,propsValue:{reference:taskId}});
  assert.equal(pending.status, 'pending');
  assert.equal(pending.video_url, '');
  const completed = await actions.get_task.run({auth,propsValue:{reference:taskId}});
  assert.equal(completed.status, 'completed');
  assert.equal(completed.task_id, taskId);
  assert.equal(completed.trace_id, traceId);
  assert.equal(completed.video_id, 'video-id');
  assert.equal(completed.video_url, 'https://example.test/video.mp4');
  assert.equal(completed.thumbnail_url, 'https://example.test/thumb.jpg');
  assert.equal(completed.video_width, 1360);
  assert.equal(completed.video_height, 752);
  for (const call of send.mock.calls) assert.deepEqual(call.arguments[0].body, {action:'retrieve',id:taskId});
});

test('failed and unresolved tasks remain distinct without exposing raw request or error details', async (t) => {
  const responses = [
    task({success:false,task_id:taskId,error:{code:'content_rejected',message:'private detail'}}, {finished_at:1}),
    {},
  ];
  t.mock.method(transport, 'sendRequest', async () => ({body:responses.shift()}));
  const failed = await actions.get_task.run({auth,propsValue:{reference:taskId}});
  assert.equal(failed.status, 'failed');
  assert.equal(failed.error_code, 'content_rejected');
  assert.doesNotMatch(JSON.stringify(failed), /private detail|offline-fixture/);
  const unresolved = await actions.get_task.run({auth,propsValue:{reference:otherId}});
  assert.equal(unresolved.status, 'unresolved');
});

test('batch matches original IDs, restores requested order and marks omitted IDs unresolved', async (t) => {
  const send = t.mock.method(transport, 'sendRequest', async () => ({body:{count:1,items:[task(terminal(),{finished_at:1})]}}));
  const value = await actions.get_tasks.run({auth,propsValue:{ids:JSON.stringify([otherId,taskId])}});
  assert.deepEqual(value.items.map(x => x.status), ['unresolved','completed']);
  assert.equal(value.items[1].video_url, 'https://example.test/video.mp4');
  assert.deepEqual(send.mock.calls[0].arguments[0].body, {action:'retrieve_batch',ids:[otherId,taskId]});
});

test('mismatched and unrecognizable terminal results fail closed', async (t) => {
  const responses = [
    {...task(undefined),id:otherId},
    task({...terminal(),task_id:otherId},{finished_at:1}),
    task({...terminal(),video_url:'http://example.test/video.mp4'},{finished_at:1}),
    task({...terminal(),state:'running'},{finished_at:1}),
    {items:[{id:otherId,finished_at:null}],count:1},
  ];
  const send = t.mock.method(transport,'sendRequest',async()=>({body:responses.shift()}));
  for (let i=0;i<4;i++) await assert.rejects(actions.get_task.run({auth,propsValue:{reference:taskId}}));
  await assert.rejects(actions.get_tasks.run({auth,propsValue:{ids:JSON.stringify([taskId])}}), /did not match/);
  assert.equal(send.mock.callCount(),5);
});

test('an ambiguous submission does not retry and directs the user to request history', async (t) => {
  const send = t.mock.method(transport,'sendRequest',async()=>({body:{}}));
  await assert.rejects(actions.generate_video.run({auth,propsValue:{prompt:'A boat'}}), /Check request history/);
  assert.equal(send.mock.callCount(),1);
});
