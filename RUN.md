# METAXY 运行说明

## 本机启动

安装 [Node.js 24](https://nodejs.org/)，使用近期版本的 Edge 或 Chrome。完整解压仓库，保留 game 与各素材目录的同级关系。源码与资源约 700 MB。

在 README.md 所在目录打开终端，Windows、macOS 和 Linux 均可使用以下命令。

~~~sh
node --version
cd game
node server.js
~~~

保持终端开启，访问 [游戏首页](http://127.0.0.1:3217/)。[健康检查](http://127.0.0.1:3217/healthz) 应返回 {"ok":true}。退出时在终端按 Ctrl+C。

## 账号与存档

- 首次选择创建账号。用户名为 3 至 24 位英文字母、数字或下划线，密码为 8 至 128 个字符。请使用独立的测试密码。
- 也可在启动前进入 game 目录运行 node create-demo.cjs。终端会显示本机测试账号和随机密码，已有账号不会覆盖。
- 每个账号保留一份进度。默认 SQLite 数据库在 game/accounts/metaxy.sqlite。停服后备份整个 accounts 目录，重启后登录原账号即可继续。
- 本机服务只监听回环地址。手机上的 127.0.0.1 指手机自身。线上试玩和本机存档各自独立。

## 可选联网对话

在游戏设置中选择「设置 API」，选择 DeepSeek 或 OpenAI，填入服务商提供的模型 ID 和自己的密钥。「测试并保存」会发送一条短消息，可能产生费用。通过后可在游戏内的手机上自由聊天。不配置也可以体验固定剧情和小游戏。

密钥保存在当前标签页的会话存储中，经本机服务转发。调用时会发送相关对话与游戏上下文。请勿输入隐私资料，也不要把密钥写进源码、Issue 或录屏。

## 测试与排错

在 game 目录运行 npm test。PowerShell 如限制执行 npm.ps1 可用 npm.cmd test。测试会启动临时服务，请先释放冲突端口。依赖私有训练语料的测试会跳过。

| 现象 | 处理 |
| --- | --- |
| 找不到 node:sqlite | 用 node --version 确认当前终端使用 Node.js 24 |
| EADDRINUSE | 检查是否已启动本机服务 |
| 直接打开 HTML 没有画面 | 改用上方 HTTP 地址，检查素材路径 |
| 模型连接失败 | 核对服务商、模型 ID、网络和余额 |
| 只有音效 | 公开版未附背景音乐。可将有权使用的音频放到 game/town.mp3，并在 game/index.html 的 title 前加入 `<meta name="town-music">` |

## 可选客户端

浏览器即可体验核心玩法。MetaxyClient 是 .NET MAUI 外壳。构建需 .NET 10 SDK、MAUI 工作负载与平台工具链。请先将 MainPage.xaml.cs 内的 Origin 占位地址换为自有 HTTPS 站点源地址，末尾不加斜杠。Android 使用横屏。未附比赛服务器专用接入配置或签名凭据。
