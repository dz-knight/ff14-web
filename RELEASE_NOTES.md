# FF14 物价百科 Web 更新说明

## v1.1.5 · 2026-12-17

- 修正销售排行漏项。每批最多查询 100 个物品，缺项自动补查一次。仍有缺项时显示数量，不缓存残缺结果。
- 区分市场读取失败和暂无上架。价格表及最低价显示上传距今多久，达到 24 小时标注“可能过期”。利润估算会提醒旧报价或时间未知的报价。
- 新增本地配方、用途及普通商店索引。即使 CafeMaker 不可用，也能查阅 13,892 条配方，查看材料、产出和已定位的商店，并联网计算利润。
- 补齐 51 个可交易物品，双语映射共 17,374 条。修正部分繁中服招募混入国服的问题。
- 修复响应正文读取超时失效。物品数据工具升级至 Lumina 8.0.1。

物价由玩家上传，交易前请在游戏内核对。任务查询仍依赖 CafeMaker。

## v1.1.4

维护与重构版本：前端代码结构整理 + 维护工具链就位，无面向用户的功能变化。

### 主要变化

- **前端拆分为 ES 模块**：原 4,171 行单文件 `app.js` 拆成 `js/` 下 14 个职责单一的模块，`app.js` 变为约 180 行的入口；`index.html` 以 `type="module"` 加载。模块间为单向依赖，无循环。
- **国服译名差异改为数据维护**：原先硬编码在代码里的物品别名移入 `data/item_aliases.json`，运行时经 `registerItemAliases` 加载。今后遇到国服译名/括号空格差异，**改数据文件即可，不必发新版**。
- **版本号单一来源**：新增 `version.json` + `tools/sync-version.js`。
- **`npm test` / `npm run serve`**：新增 `package.json`，一条命令跑全部 6 个 Node 回归套件或本地预览。
- **`update_mapping.bat`**：国服版本更新后一键重新生成 `data/item_mapping.min.json`，输出自动定位到本仓库 `data/`。
- **预览服务器**：`tools/serve-static-utf8.js` 放行 `js/*.js` 与 `data/item_aliases.json`。

### 兼容性

- 桌面版（`ff14-`）同步做了同样的模块拆分，行为一致。
- 招募、本地排序、利润计算仍为独立 UMD 脚本，未改动。

### 验证

- `npm test`：6 个 Node 回归套件全部通过（含 17,323 条映射物品的品质覆盖）。
- `node --check`：全部 `js/*.js` 与 `app.js` 语法通过；模块 import 图经 Node 模拟加载验证无缺失/无循环。

### 使用与限制

- 译名/括号空格类问题今后优先改 `data/item_aliases.json`；仅当需要全新解析逻辑时才改代码。
- 市场价格仍依赖 Universalis 玩家上传数据；第三方接口可用性不在本版本承诺范围。

## v1.1.3

本版本同步修复网页版和桌面版整类 HQ / 非 HQ 筛选问题，不对高山茶或其他单个物品设置白名单。

### 修复内容

- 本地双语映射和百科兜底查询不再把缺失的品质信息默认成“不支持 HQ”。品质未知时仍可筛选，不额外等待百科接口。
- 市场总览顶部明确显示“品质：全部 / HQ / 非 HQ”；最低价、上架数和库存量随所选品质切换。
- 市场中已经存在 HQ 上架时，即使物品资料错误标记为普通品质，也保留 HQ 筛选。
- 所选品质没有上架时明确显示“暂无上架”，不会混入另一种品质；缺失上架 ID 时，同价同数量的 HQ / 非 HQ 记录不会再互相去重。
- 商品资料缺失时显示“品质信息待确认”，不再误标“普通品质”。同步更新脚本缓存版本。

### 验证

- `node --check app.js`
- `node tools/test-market-quality.js`：覆盖本地 17,323 条物品映射，以及元数据真/假/未知、品质切换、空结果、加载状态和去重。
- `node tools/test-app-regressions.js`：已接入上述品质回归，避免后续优化再次隐藏筛选。
- `node tools/test-search-ranking.js`
- `node tools/test-market-calculations.js`
- `node tools/test-party-finder.js`
- `node tools/test-static-server.js`

### 使用与限制

- 在商品详情的“市场总览”顶部切换品质；默认“全部”合并两种品质，不是单独的 HQ 报价。
- 缺少物品资料且没有 HQ 上架时，保留筛选不代表该物品一定能制作 HQ；以实际上架记录和游戏内资料为准。
- 市场价格仍依赖 Universalis 和玩家上传数据；本次不保证第三方接口持续可用，也未修改销售排行或配方利润的品质统计口径。
- 本版本不涉及数据迁移。若出现新回归，可退回 v1.1.2，但旧版不包含本次品质修复。
- 问题反馈请提供物品名称、区服、品质选项和页面截图，提交到对应 GitHub 仓库 Issues。
### 部署

发布对应标签的静态文件，刷新后确认页面构建号为 v1.1.3。本 Release 不含桌面安装包。

## v1.1.2 - 2026-09-10

本版本修复国服招募识别逻辑：不再依赖会变化的世界 ID，直接根据 Remote Party Finder 接口返回的 `datacenter` 字段判断国服。网页版与桌面版使用同一套实现，并补充缺失大区字段、旧世界 ID、新世界 ID和国际服大区的回归覆盖。

### 验证

- `node --check party-finder.js`
- `node tools/test-party-finder.js`
- 实时接口列表请求返回 `200`，当前响应条目均包含 `datacenter`
## v1.1.1 - 2026-08-23

本次更新修复中文物品名称与国服 Wiki 页面标题之间的翻译和空格差异。

- 增加 `第四期重建用的特供硅砂（检）` / `第四期重建用的特供硅沙（检）` 到本地别名映射，统一使用 Universalis 物品 ID `31999`
- 本地别名优先走映射表，不再等待故障的 CafeMaker，价格查询继续由 Universalis 提供
- Wiki 搜索统一清理零宽字符、全角空格和多余空格，并规范化括号前后的空格
- 物品 Wiki 入口改为规范化 Wiki 搜索 URL，避免直接文章标题因空格差异失效
- 增加 521 个括号名称和 39 个空白名称的批量回归覆盖

### 验证

- `node --check party-finder.js`
ode --check app.js`
- `node --check party-finder.js`
ode tools/test-app-regressions.js`
- `node --check party-finder.js`
ode tools/test-party-finder.js`
- `node --check party-finder.js`
ode tools/test-search-ranking.js`
- `node --check party-finder.js`
ode tools/test-market-calculations.js`
- `node --check party-finder.js`
ode tools/test-static-server.js`
- 本地浏览器验证 `黄铜头冠（日长石）` 与 `第四期重建用的特供硅砂（检）` 的 Wiki 搜索地址

## v1.1.0 - 2026-08-18

本次更新新增国服实时招募查询，并完善第三方接口异常与快速切换条件时的容错。

- 首页新增“查招募”入口，可查看当前国服招募列表
- 支持按名称或描述搜索，并按陆行鸟、猫小胖、莫古力、豆豆柴和任务分类筛选
- 支持本地分页、手动刷新、招募详情和返回列表
- 特殊迷宫使用源站实际支持的 `V&C Dungeon Finder` 参数
- 兼容 `FieldOperations` / `AdventuringForays` 等分类别名
- 分页并发读取时按招募 ID 去重；部分分页失败会显示具体失败页
- 使用 `AbortController` 与请求代次隔离，旧请求不会覆盖最新条件
- 详情中的职业、目的、条件、战利品规则和类型均使用中文友好显示，未知值不直接暴露内部枚举

### 数据源与限制

- 市场价格继续由 Universalis 提供
- 招募数据由 `https://xivpf.littlenightmare.top/api` 实时提供
- 纯静态网页无法自定义请求 User-Agent；目前源站允许跨域访问，但未来策略变化时可能需要同源代理
- “特殊迷宫探索”只显示当前仍有效且被源站归入该分类的招募；没有活跃招募时会显示空结果

### 验证

- `node --check party-finder.js`
ode --check party-finder.js`
- `node --check party-finder.js`
ode tools/test-party-finder.js`
- `node --check party-finder.js`
ode tools/test-search-ranking.js`
- `node --check party-finder.js`
ode tools/test-market-calculations.js`
- 桌面 `1280x720` 与移动端 `390x844` 浏览器流程验证
- 实时 API 列表、详情、CORS、特殊迷宫和特殊场景分类烟测

## v1.0.9 - 2026-08-13

本次更新重点优化中文模糊搜索，并降低 CafeMaker 故障对查询入口的影响。

- 物品搜索优先扫描本地 17,000+ 条双语映射，输入 `秘银` 会立即显示 `秘银矿`、`秘银锭` 等候选
- 中文、英文和同名物品都按相关度排序；同名物品显示 ID，避免误选
- 模糊搜索不再自动跳转，任务名称搜索同样要求用户选择准确结果；直接输入任务 ID 仍可打开任务
- 物品与任务查询独立容错，任一远程查询失败都不会拖垮另一类结果
- CafeMaker 搜索请求增加 4 秒超时；服务不可用时优先保留本地物品候选和 Universalis 市场价格
- 增加搜索与详情加载令牌，避免较慢的旧请求覆盖用户刚输入或刚选择的内容

CafeMaker 当前返回 Cloudflare `530 / 1016`，说明其域名所配置的源站 DNS 无法解析或不可达。市场价格数据源仍是 Universalis；CafeMaker 只承担百科详情和任务等远程数据补充。

## 验证

- `node --check party-finder.js`
ode --check app.js`
- `node --check party-finder.js`
ode --check search-ranking.js`
- `node --check party-finder.js`
ode tools/test-search-ranking.js`
- `node --check party-finder.js`
ode tools/test-market-calculations.js`
- 浏览器验证 `秘银` 候选、同名物品 ID、选择后详情和 Universalis 国服价格

## 2026-06-09 图片修复

新增物品图标不显示的原因是旧图标镜像站尚未同步 7.5x 的部分图标，例如 `023000/023624.png` 会返回 404。

- 前端图标地址优先使用 XIVAPI v2 asset 接口，避开旧镜像未同步导致的 404
- 本地静态调试服务器的 `/__icon` 代理同步增加 XIVAPI v2 兜底
- 更新 `index.html` 中的 `app.js` 缓存版本，确保 GitHub Pages 和浏览器客户端加载修复后的脚本

## 验证

- `node --check party-finder.js`
ode --check app.js`
- `node --check party-finder.js`
ode --check tools/serve-static-utf8.js`
- 本地 `/__icon?path=023000%2F023624.png` 返回 `200 image/png`

## 2026-06-09

本次更新刷新了内置双语物品映射表，补齐 45 个当前可交易但旧映射表缺失的物品。

- 补齐 `奥克塞西亚能源包` / `Auxesia Drone Module`，现在可以直接用中文或英文搜索
- 补齐奥克塞西亚、宇宙探索、塔可饼委托、坐骑/宠物/乐谱/装备箱等相关新增可交易物品
- 映射表继续使用本地国服客户端中文数据 + XIVAPI 英文数据生成，保留中文描述和本地图标路径
- 更新映射表缓存版本，减少 GitHub Pages 或浏览器继续加载旧数据的情况

## 验证

- 重新生成候选映射表并比对旧表，确认本次只补入 45 个缺失可交易物品
- 校验 `奥克塞西亚能源包`、`宇宙金属置物架`、`色素` 等新增条目已存在于网页端映射表
- `node --check party-finder.js`
ode --check app.js`

## 2026-05-29

本次更新重点补齐区服销售排行和配方利润计算，并修复网页端排行图片显示问题。

- 新增“当前区服销售排行”，可按中国全区、大区、世界服查看前 30 名价格排行和销量排行
- 价格排行按当前售卖最低价排序，不再使用“销量 × 价格”作为价格排行依据
- 新增配方成本与利润计算，点击“计算利润”后才读取材料价格，避免拖慢页面初始加载
- 利润计算支持选择中国全区、大区、世界服，并显示材料单价、成本总价、当前售卖最低价、税费、税后利润和利润率
- 材料缺价时会标记“暂无价格”，不输出容易误导的利润结果
- 优化排行加载速度，使用批量并发读取市场聚合数据；短时缓存只用于刷新期间预览或接口失败兜底
- 修复网页端排行物品名显示为 `Item #xxxx` 和物品图标不显示的问题

## 验证

- `node --check party-finder.js`
ode --check app.js`
- `node --check party-finder.js`
ode --check market-calculations.js`
- `node --check party-finder.js`
ode tools/test-market-calculations.js`
- Edge 本地页面验证排行图标通过 `/__icon` 加载，图片
aturalWidth > 0`

## 2026-05-25

本次更新重点补齐国服大区筛选和 NPC 商店来源信息。

- 新增大区筛选按钮，可按 `陆行鸟`、`莫古力`、`猫小胖`、`豆豆柴` 查看市场价格
- 市场总览和世界服价格表会跟随当前大区筛选刷新
- 普通 NPC 商店来源现在显示 NPC 售价、NPC 名称、地图位置
- 能从数据源确认的 NPC 位置会精确显示到 `X:多少 Y:多少`
- 对缺少明确 NPC 或缺少坐标的数据记录，不再显示“待确认 NPC”，避免误导
- 更新静态资源版本参数，减少 GitHub Pages 客户端继续使用旧脚本的情况

## 验证

- `node --check party-finder.js`
ode --check app.js`
- Chrome headless 烟测橙汁页面，确认沙沙梅洛显示 `黑衣森林 / 格里达尼亚旧街 / X:14.5 Y:8.5`

## 2026-05-20

本次上传主要是网页端前端逻辑和文案同步整理，目标是和桌面端保持一致。

- 同步桌面端已验证的前端实现到网页端
- 修复物品详情中的国服 Wiki 跳转逻辑，物品词条优先直达详细页
- 新增白天 / 黑夜主题切换，并记住用户上次选择
- 修复 `HQ / 非 HQ` 模式下市场总览与世界服价格表的排序和统计表现
- 修复关联物品点击后详情页偶发显示英文名的问题，双语映射命中后统一优先显示中文名
- 修复搜索联想结果层遮挡搜索栏的问题，联想面板位置与间距重新整理
- 修复首页与价格表中的乱码文案
- 清理旧的重复前端覆盖逻辑，减少缓存和运行分叉问题

## 兼容性说明

- 仍然是纯静态网页，无需新增后端
- 页面脚本语法检查通过：
ode --check app.js`
