# Ubuntu Demo 部署
使用支持 node:sqlite 的 Node 24。无需安装第三方模块。
将包解压到独立目录，默认是 ~/metaxy-demo。把填好的服务器填写表.env 放在这个目录中，与 game 同级。更新时不要把空模板盖在填好的表上。
GAME_DATA 必须是程序目录之外的可写绝对路径。启动脚本仅读 GAME_ORIGIN 与 GAME_DATA，其余字段用于 SSH 传输。
在解压目录执行 sh game/deploy/start.sh 即可前台测试。检查服务可用性用 curl -H 'Host: 你的域名' http://127.0.0.1:3217/healthz ，Host 应与 GAME_ORIGIN 的主机和端口一致。
生产演示使用独立域名并配置 TLS，将 nginx.conf 的 location 放入该域名的 server 段。仅反向代理，不要公开部署目录。检查 nginx -t 后再重载。
常驻启动可复制 metaxy.service 至 ~/.config/systemd/user/，使用自定义路径时先改 WorkingDirectory 和 ExecStart。确保用户服务能找到 node。执行 systemctl --user daemon-reload 和 systemctl --user enable --now metaxy.service。退出 SSH 后维持服务需由管理员启用 linger。
备份使用 sh game/deploy/start.sh ../服务器填写表.env backup，另存尚未迁移的旧 JSON。恢复时停服，把快照作为 metaxy.sqlite 放到新的空存档目录，改 GAME_DATA 后启动。
包中没有账户、密钥或模型服务配置。默认不调用真实模型。
## 本机维护
在 game 目录运行。先指定 GAME_DATA 环境变量为目标存档目录。默认使用 game/accounts。只在本机终端执行，没有网页管理入口。
- node admin.js status 查看账号、游戏日、页面、存档版本及更新时间。
- node admin.js usage 查看各账号每天的模型用量和异常次数。可追加账号筛选。按 UTC 汇总，unknown 是没有用量数据的次数，超时后实际计费以供应商为准。仅统计更新后的直接模型请求，未接社区模型。
- node backup.js 创建整库快照，保管好文件，其中包含账号和存档。
- 先停服并关闭游戏页面。node admin.js reset demo_stage 重置这个测试号，保留登录资料与用量记录。
- node admin.js restore demo_stage 快照文件名 从 backups 中同一账号的快照恢复。重置和恢复均要求账号以 demo_ 开头，操作前自动备份，完成后重启服务重新登录。
- 每日自动备份可将 deploy/metaxy-backup.service 和 deploy/metaxy-backup.timer 复制到 ~/.config/systemd/user/，按实际路径调整服务文件，执行 systemctl --user daemon-reload 和 systemctl --user enable --now metaxy-backup.timer。服务器本地时间凌晨四点运行，需开启 linger。快照不会自动删除，定期检查磁盘空间。
- 书库维护 modules/books.json，body 是章节数组，每章有 title 和 text。已购才下发正文。小崽自主翻读每次解锁一章，最近三章各取最多 160 字用于检索。旧存档从下次阅读开始记录章节。
- 礼物价格和小卖部品名在 modules/shop.json，保留现有礼物名和商品图标编号。新增美术仍需配置摆放位置和素材。海龟汤题库在 soup.json。修改后重启。
## 评委账号使用服务器 API
先在非公开环境注册好每位评委的独立账号。使用 metaxy.service 的用户可在 ~/.config/metaxy/model.env 中配置以下变量，目录权限 700，文件权限 600。不要把此文件放进项目、上传包或发给评委。
- METAXY_SERVICE=deepseek 或 openai，填写一个服务名
- METAXY_MODEL 填实际可用的模型 ID
- METAXY_API_KEY 填专用密钥
- METAXY_TRIAL_USERS 填已注册的账号，多个账号用英文逗号分隔
每行使用 变量名=值。更新服务文件后执行 systemctl --user daemon-reload 和 systemctl --user restart metaxy.service。账号尚未创建时服务会拒绝带此配置启动。评审前请设置供应商的用量上限，游戏内电量不是计费上限。未设置密钥时保留原有玩家自配方式。会话管理模型不启用。
