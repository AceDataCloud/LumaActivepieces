import { createPiece } from '@activepieces/pieces-framework';
import { aceAuth } from './lib/auth';
import { generateVideo, extendVideo } from './lib/actions/generate';
import { getTask, getTasks } from './lib/actions/get-task';

export const luma = createPiece({
  displayName: 'Luma Video',
  description: 'Create and extend Luma videos and recover existing tasks through Ace Data Cloud.',
  logoUrl: 'https://cdn.acedata.cloud/ahjfwi.png',
  authors: ['Ace Data Cloud'],
  minimumSupportedRelease: '0.94.0',
  auth: aceAuth,
  actions: [generateVideo, extendVideo, getTask, getTasks],
  triggers: [],
});
