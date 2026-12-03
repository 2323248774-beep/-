# 手机端 Family PWA

这是 测试版 的手机端页面。正式入口是 `index.html`，单文件演示入口是 `demo.html`。

- 正式版通过网关 WebSocket 读取 `memory.search`，并通过 `chat.send` / `sos.trigger` 执行操作。
- 演示版不连接网关，不会真的通知家人。
- 老人模式只保留核心状态和 SOS；家属模式额外显示湿度、睡眠、网关状态和时间线。
- 断网时显示大字提示，并明确说明 SOS 可能无法发送。
- 页面默认简体中文，可在设置里切换 `越南语`。
- 前端不保存 Home Assistant、Zalo、Telegram 的任何密钥。

完整的接入和验收说明见仓库根目录的 `README-MOBILE.md`。
