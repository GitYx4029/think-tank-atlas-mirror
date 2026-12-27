# 经纬 Atlas · 公开镜像

在 Trae 打开仓库，将 public 设为静态站点根目录，部署到域名根路径。无需构建、安装依赖、账号或数据库。可在仓库根目录运行以下命令预览，访问 http://localhost:8080/ 。

    python3 -m http.server 8080 --directory public

首页为 / ，智库目录为 /directory.html 。前沿、研究、金融、政策和每日推送分别使用 /frontier.html 的 #brief、#research、#finance、#policies、#daily 锚点。直接使用 HTTP 服务预览，以便浏览器加载模块与 JSON。

日报索引位于 public/data/daily/index.json ，按日期倒序排列。每期对应一份 YYYY-MM-DD.json ，包含当期全部条目。历史链接格式为 /frontier.html?day=YYYY-MM-DD#daily 。更新时请同时发布索引和期次文件，避免为 JSON 配置长期缓存。

/rss.xml 与 /frontier-rss.xml 提供目录和前沿订阅。XML 中的来源链接指向公开首发页面。如需将频道链接换为镜像网址，可在确定域名后更新 XML 的频道链接。外部资料保留原文链接。

偏好、收藏、有用标记和近七天简报操作次数保存在浏览器中。读者主动提交的本期评价和建议通过 Netlify Forms 接收。使用概况和试用邀请邮箱仅在读者勾选时随建议提交。仅存入受限的表单后台，不得写入仓库。
