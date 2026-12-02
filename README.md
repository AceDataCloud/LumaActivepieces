# Luma Video for Activepieces

<img src="https://cdn.acedata.cloud/ahjfwi.png" alt="Luma Video" width="72">

[简体中文](README.zh-CN.md)

Create a Luma video from text or optional first/last frame images, extend an existing video by ID or URL, and retrieve one or more original tasks. Ace Data Cloud independently maintains this Piece. [Public API contract](https://platform.acedata.cloud/api/v1/services/luma/?lang=en)

## Install

In self-hosted Activepieces 0.94.0 or later, open **Platform Admin → Catalogue → Pieces → Install Piece**. Select **NPM Registry** and enter `@acedatacloud/piece-luma` version `0.1.0`. To build a local archive, run `npm ci`, `npm test` and `npm pack`, then select **Upload Archive**. This independently maintained package is not represented as a listing in the Activepieces shared catalogue.

## Connect your application

Open an [application](https://platform.acedata.cloud/console/applications?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen) with Luma access and copy its **API KEY**, or create a dedicated key under **Manage Keys → Create**. If your key uses **Allowed APIs**, allow `/luma/videos` and `/luma/tasks`. Enter the key in the Activepieces connection without a Bearer prefix. Check your application balance and [current pricing](https://platform.acedata.cloud/services/luma?tab=pricing) before a generation or extension.

## Run the quickstart

Import [the example flow](examples/luma-quickstart.json) and select your connection on both steps. **Create a Luma video** submits one asynchronous request and returns `task_id`; the next action retrieves that same ID. A task may still be pending: repeat only the lookup later, and use `video_url` or `video_id` after completion. **Get Luma tasks in a batch** accepts a JSON array of existing task IDs and returns a result for each requested ID.

Generation and extension may incur charges. Keep **Retry on Failure** off for creation and extension. Timeouts and 429 responses are not automatically retried. If a submission fails before an ID is returned, check the original application request history before resubmitting. An unresolved ID is distinct from a failed task.

Reference images and videos must be publicly accessible HTTPS URLs that you are authorized to use. The Piece sends the URLs to the fixed Ace Data Cloud API; it does not fetch them itself. A callback is optional and should be an HTTPS endpoint you control. Output URLs may expire. The Piece forces asynchronous submissions; it does not expose the synchronous timeout option.
