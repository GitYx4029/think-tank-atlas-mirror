# 经纬 Atlas · 公开镜像

在 Trae 打开仓库，将 public 设为静态站点根目录，部署到域名根路径。无需构建、安装依赖、账号或数据库。可在仓库根目录运行以下命令预览，访问 http://localhost:8080/ 。

    python3 -m http.server 8080 --directory public

首页为 / ，智库目录为 /directory.html 。前沿、研究、金融、政策和每日推送分别使用 /frontier.html 的 #brief、#research、#finance、#policies、#daily 锚点。直接使用 HTTP 服务预览，以便浏览器加载模块与 JSON。

日报索引位于 public/data/daily/index.json ，按日期倒序排列。每期对应一份 YYYY-MM-DD.json ，包含当期全部条目。历史链接格式为 /frontier.html?day=YYYY-MM-DD#daily 。每次将期次和索引一起提交，保持日期、数量、正文一致。Netlify 通过 /atlas-daily/ 转发到本公共仓库 main 的同名文件。镜像会核对日期、条数和字段。实时读取失败时会标示存档日期。本地静态预览没有转发规则，默认只显示存档。

保留仓库根目录 netlify.toml 中的发布目录、构建命令、转发和忽略规则。新版首次成功上线后，只有日报 JSON 变更的提交通常会自动跳过构建。程序、样式及其他栏目仍走正常部署。不要对混合提交跳过部署。核验时分别检查 main、实时索引和页面，部署记录不能代替页面数据检查。

/rss.xml 与 /frontier-rss.xml 提供目录和前沿订阅。XML 中的来源链接指向公开首发页面。如需将频道链接换为镜像网址，可在确定域名后更新 XML 的频道链接。外部资料保留原文链接。

偏好、收藏、有用标记和近七天简报操作次数保存在浏览器中。读者主动提交的本期评价和建议通过 Netlify Forms 接收。使用概况和试用邀请邮箱仅在读者勾选时随建议提交。仅存入受限的表单后台，不得写入仓库。
