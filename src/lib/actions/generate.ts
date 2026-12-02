import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { post } from '../client';
import { httpsUrl, optionalText, optionalUrl, requiredText, videoOptions } from '../contracts';
import { submission } from '../task';

const options = {
  aspect_ratio: Property.ShortText({
    displayName: 'Aspect ratio', required: false,
    description: 'Optional; for example 16:9. The service default applies when empty.',
  }),
  end_image_url: Property.ShortText({
    displayName: 'End image URL', required: false,
    description: 'Optional public HTTPS image to use as the final frame.',
  }),
  loop: Property.Checkbox({ displayName: 'Loop', required: false, defaultValue: false }),
  enhancement: Property.Checkbox({
    displayName: 'Enhance prompt', required: false, defaultValue: true,
    description: 'Let the service improve the prompt; turn off for a more literal prompt.',
  }),
  callback_url: Property.ShortText({
    displayName: 'Callback URL', required: false,
    description: 'Optional HTTPS endpoint you control for the completed result.',
  }),
};

export const generateVideo = createAction({
  name: 'generate_video',
  displayName: 'Create a Luma video',
  description: 'Submit one billable text or image-to-video task. Recover the result using its task ID.',
  auth: aceAuth,
  props: {
    prompt: Property.LongText({ displayName: 'Prompt', required: true }),
    start_image_url: Property.ShortText({
      displayName: 'Start image URL', required: false,
      description: 'Optional public HTTPS image to use as the first frame.',
    }),
    ...options,
  },
  async run({ auth, propsValue }) {
    const prompt = requiredText(propsValue.prompt, 'your video prompt');
    const start = optionalUrl(propsValue.start_image_url, 'the start image');
    const body: Record<string, unknown> = {
      action: 'generate', async: true, prompt, ...videoOptions(propsValue),
    };
    if (start) body.start_image_url = start;
    return submission(await post(auth.secret_text, '/luma/videos', body));
  },
});

export const extendVideo = createAction({
  name: 'extend_video',
  displayName: 'Extend a Luma video',
  description: 'Submit one billable extension using an existing video ID or URL.',
  auth: aceAuth,
  props: {
    source_type: Property.StaticDropdown({
      displayName: 'Source type', required: true,
      options: { options: [
        { label: 'Video ID', value: 'video_id' },
        { label: 'Video URL', value: 'video_url' },
      ] },
    }),
    source: Property.ShortText({
      displayName: 'Video ID or URL', required: true,
      description: 'Use the video ID or public HTTPS video URL from an existing result.',
    }),
    prompt: Property.LongText({ displayName: 'Continuation prompt', required: false }),
    ...options,
  },
  async run({ auth, propsValue }) {
    const kind = propsValue.source_type;
    if (kind !== 'video_id' && kind !== 'video_url') throw new Error('Choose a video ID or video URL.');
    const source = kind === 'video_url'
      ? httpsUrl(propsValue.source, 'the source video')
      : requiredText(propsValue.source, 'the source video ID');
    const prompt = optionalText(propsValue.prompt, 'the continuation prompt');
    const body: Record<string, unknown> = {
      action: 'extend', async: true, [kind]: source, ...videoOptions(propsValue),
    };
    if (prompt) body.prompt = prompt;
    return submission(await post(auth.secret_text, '/luma/videos', body));
  },
});
