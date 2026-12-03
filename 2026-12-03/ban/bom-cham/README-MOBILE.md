# 测试版 手机端 Web 二创

这套文件是 `ui/family/` 的替换版，目标是让家属和老人用手机浏览器打开就能使用。它保留原来的网关 WebSocket 协议，不修改后端，不把 Home Assistant token 放进浏览器。

## 文件说明

| 文件 | 作用 |
|---|---|
| `ui/family/index.html` | 正式手机端入口，默认简体中文，可切换越南语 |
| `ui/family/styles.css` | 大字体、大按钮、高对比度、安全区适配 |
| `ui/family/app.js` | 角色选择、SOS、数据刷新、提醒、联系人、设置 |
| `ui/family/api.js` | 网关 WebSocket 连接、请求超时、断线重连 |
| `ui/family/i18n.js` | 中文 / 越南语文案 |
| `ui/family/mock-data.js` | 演示数据 |
| `ui/family/demo.html` | 单文件演示版，直接打开就能看 |
| `ui/family/manifest.webmanifest` | PWA 清单 |
| `ui/family/sw.js` | 页面外壳离线缓存 |
| `ui/family/icons/` | 192 / 512 图标 |

老人模式只显示首页核心状态、SOS 和底部导航；家属模式额外显示湿度、昨晚睡眠、网关状态、时间线和快捷提醒入口。

## 放回仓库

把本目录下的 `ui/family/` 覆盖到仓库原来的 `ui/family/` 即可。

现有 `src/gateway/family-pwa.ts` 已经会把 `/family/` 映射到 `ui/family/`，所以不需要改后端路由。原来的 `manifest.json` 也保留了一份，方便旧引用继续工作。

## 预览方式

### 单文件演示

直接用手机浏览器打开：

`ui/family/demo.html`

这个文件不连接网关，不需要服务器，适合先看界面、字号和 SOS 流程。页面会明确标注“演示数据”。

### 正式版预览

在 `ui/family/` 目录启动任意静态服务器，例如：

```bash
python -m http.server 8000
```

然后打开：

`http://localhost:8000/index.html?demo=1`

### 接入真实网关

按原项目方式启动网关后，用手机打开：

`http://<设备IP>:18789/family/`

默认会连接当前网页同主机的 WebSocket。也可以在“设置 → 网关地址”里填写：

`ws://192.168.1.10:18789`

## 数据接口

页面优先复用现有协议：

- `memory.search`：读取老人资料、传感器检查、睡眠、吃药、健康记录、提醒和联系人。
- `chat.send`：发送“放音乐、语音留言、看摄像头、视频通话”等技能命令。
- `sos.trigger`：如果网关支持就直接调用；不支持时自动回退到 `chat.send` 发送 `SOS <老人姓名>`。

所有请求都经过 `api.js`，不会在页面里散落接口地址。没有配置真实数据时会显示“暂时读不到”，不会伪装成正常数据。

## 重要说明

- `index.html` 的真实 SOS 依赖网关连接；断线时页面会明确显示“未发送成功”，并提供联系人电话按钮。
- 浏览器检测到断网时会显示大字横幅：“网络已断开，SOS 可能无法发送，请直接拨打家人电话。”
- `demo.html` 的 SOS 只做界面演示，不会真的通知任何人。
- 不自动拨打 115；是否叫急救仍由家人决定。
- PWA 安装和 Service Worker 需要 HTTPS 或 localhost。局域网 HTTP 下如果无法安装，页面会提示手动添加。
- 前端没有 Home Assistant、Zalo、Telegram 的密钥。不要把这些 token 写进 HTML 或 JS。
- 如果要公开到公网，必须在前面加 HTTPS 和登录鉴权，并限制摄像头、联系人和老人信息的访问。

## 验收清单

- 360px 宽度没有横向滚动。
- 基础字号至少 20px，SOS 按钮至少 72px 高。
- 吃药、温度、是否有人、最近活动等关键数字使用 36px 大字。
- 首页首屏能看到 SOS、吃药、温度、是否有人。
- SOS 有倒计时、取消、发送中、成功、失败五种状态。
- 发送失败时能一键拨打第一联系人。
- 断网时有醒目大字提示。
- 字体大小、语言、角色选择能保存到本机。
- 手机浏览器可以“添加到主屏幕”。
