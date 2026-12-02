import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { getExistingTask, getExistingTasks } from '../task';

export const getTask = createAction({
  name: 'get_task',
  displayName: 'Get a Luma task',
  description: 'Retrieve an existing task using its original task ID.',
  auth: aceAuth,
  props: {
    reference: Property.ShortText({
      displayName: 'Original task ID', required: true,
      description: 'Use the task_id returned by creation or extension.',
    }),
  },
  async run({ auth, propsValue }) {
    return getExistingTask(auth.secret_text, propsValue.reference);
  },
});

export const getTasks = createAction({
  name: 'get_tasks',
  displayName: 'Get Luma tasks in a batch',
  description: 'Retrieve existing tasks without starting new generations.',
  auth: aceAuth,
  props: {
    ids: Property.LongText({
      displayName: 'Task IDs as a JSON array', required: true,
      description: 'For example ["first-task-id","second-task-id"].',
    }),
  },
  async run({ auth, propsValue }) {
    return getExistingTasks(auth.secret_text, propsValue.ids);
  },
});
