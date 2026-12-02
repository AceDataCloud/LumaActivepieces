# Luma Video for Activepieces

<img src="https://cdn.acedata.cloud/ahjfwi.png" alt="Luma Video" width="72">

这个独立 Piece 通过 Ace Data Cloud 支持文本、首尾帧生成视频，按视频 ID 或 URL 续写，并单个或批量查询原任务。服务合同见 [Luma API](https://platform.acedata.cloud/api/v1/services/luma/?lang=zh-cn)。

在自托管 Activepieces 0.94.0 或更高版本中，进入 **Platform Admin → Catalogue → Pieces → Install Piece**，选择 **NPM Registry**，安装 @acedatacloud/piece-luma 版本 0.1.0。该作者包尚不代表 Activepieces 共享目录已收录。

从 [Applications](https://platform.acedata.cloud/console/applications?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen) 复制应用 API Key，或在 **Manage Keys → Create** 创建单独的 Key；如启用了 Allowed APIs，需允许 /luma/videos 和 /luma/tasks。连接中只填写 Key，不加 Bearer；生成或续写前检查余额和当前价格。

导入[示例流程](examples/luma-quickstart.json)，在两个步骤选择连接。创建动作只提交一次并返回 task_id，查询步骤复用该 ID；未完成时只重复查询。成功后使用 video_url 或 video_id。批量查询接收任务 ID 的 JSON 数组。

生成和续写可能计费，关闭这两个动作的 **Retry on Failure**。超时或 429 不会自动重试；若提交未返回 ID，重新提交前先检查原应用请求历史。找不到任务与任务失败是不同状态。素材需有使用权，图片及视频需是公网可访问的 HTTPS 链接；可选回调应指向自己控制的 HTTPS 地址，产物链接可能过期。
