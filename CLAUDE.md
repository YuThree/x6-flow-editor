# X6 Flow Editor — CLAUDE.md

## 项目速览

基于 **AntV X6 3.x + Vue 2.x** 的可视化流程图编辑器，核心是 `FlowEditor.vue`（Graph 初始化、节点/连线 CRUD、拖拽放置、框选、撤销重做、缩略图）。

### 目录结构

```
src/
├── main.js                   # Vue 入口
├── App.vue                   # 根组件
├── components/
│   ├── FlowEditor.vue        # 主编辑器（核心）
│   ├── AgentNode.vue         # 自定义 Vue 节点（x6-vue-shape 渲染）
│   ├── NodeItem.vue          # 左侧节点面板项
│   ├── ZoomControls.vue      # 缩放控件（+/-/百分比/自适应/回到中心）
│   └── MinimapPanel.vue      # 缩略图面板
├── config/
│   ├── nodeConfig.js         # 节点类型配置（sampleNodes、dropdownMenus）
│   └── edgeConfig.js         # 连线配置（sampleEdges）
└── utils/
    └── graphHelper.js        # Graph 初始化 + 工具函数
```

### 快速启动

```bash
cd x6-flow-editor && npm install && npm run dev   # → http://localhost:8080
```

开发服务器占用 8080 端口，dev server 会自动重启。

### 已有功能（无需再读代码理解）

- **自定义 Vue 节点**：通过 `@antv/x6-vue-shape` 渲染，支持图标/标签/状态色、`change:data` 事件驱动
- **节点面板**：左侧拖拽放置，`nodeConfig.js` 配置节点类型
- **画布操作**：拖拽、连线（连接桩端口 `port-{group}-{index}`）、框选、快速连接、平行连线避让、浮动菜单
- **属性面板**：右侧可拖拽调宽，节点名称编辑实时同步画布
- **连线编辑**：颜色/线型/粗细/箭头 + 双击标签编辑
- **撤销/重做**：X6 History 插件，过滤 `ports`/`vertices`/`tools` 变化
- **缩放/导航**：ZoomControls 组件 + 缩略图导航（事件驱动刷新）
- **自定义数据录入**：节点右键"编辑"弹框，按 `customFields` 配置动态渲染
- **导入导出**：融合为一个 JSON 弹框
- **复制粘贴**：节点/连线完整还原（含 edge 样式、路径）
- **编辑/查看模式**：`FlowEditor.viewMode` 标志位，切换时 `graph.isViewMode = true/false`，所有事件钩子统一 guard 检查；编辑按钮在查看模式下隐藏
- **查看数据**：查看模式下右键节点→"查看数据"，弹出只读表单展示 `customFields` / `customData`

### 待开发 / 未完成

1. **左侧基础节点动态新增** — 目前 `sampleNodes` 写死
2. **撤销操作批量还原** — 多节点/连线粘贴时逐条进撤销栈

### 配置要点

- **节点类型**：`src/config/nodeConfig.js` — `sampleNodes` 数组，每项含 `id, x, y, width, height, data({label, nodeType, icon, dropdownMenus})`
- **连线端口**：`port-right-0`, `port-left-0` 等格式，由 `addNode` / `handleSetPorts` 生成
- **连接桩个数**：节点配置中 `ports: 4`（或更多），影响连接桩渲染
- **菜单项**：`defaultDropdownMenus` 控制右键/浮动菜单，`showInViewMode: true` 在查看模式下也显示

### 关键文件

| 文件 | 职责 |
|------|------|
| `FlowEditor.vue` | 主编辑器，Graph 生命周期、事件绑定、面板切换、导入导出 |
| `AgentNode.vue` | 自定义节点渲染，支持端口拖拽连线、右键菜单、双击编辑 |
| `graphHelper.js` | `createGraph()` 初始化、`zoomToFit`、`centerContent` 等工具 |
| `nodeConfig.js` | 节点类型定义、菜单项配置 |
| `edgeConfig.js` | 连线默认样式 |
| `ZoomControls.vue` | 缩放 UI 组件 |
| `MinimapPanel.vue` | 缩略图导航 |

## 交互偏好

- **回复语言**：中文（除非明确要求英文）
- **代码注释**：中文
- **commit message**：中文（feat/fix/docs 前缀保持英文）
- **风格**：简洁直接，先结论后细节，配置查询主动检查文件系统

## 测试

**Playwright 已全局安装**（`playwright@1.61.0` + Chromium），可直接用于前端 UI 测试和截图验证。

```bash
# 确认可用
node -e "require('playwright'); console.log('OK')"

# 使用方式：写 Node.js 脚本，绝对路径引用
const { chromium } = require('/opt/homebrew/lib/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:8080');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/tmp/screenshot.png', fullPage: false });
  await browser.close();
})();
```

或直接用绝对路径 require（推荐）：
```bash
node -e "$(cat << 'SCRIPT'
const { chromium } = require('/opt/homebrew/lib/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:8080');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/tmp/verify.png' });
  const box = await page.locator('.zoom-controls-floating').boundingBox();
  console.log('zoom-controls:', box ? 'visible' : 'MISSING');
  await browser.close();
})();
SCRIPT
)"
```

常见验证场景：
- 检查 DOM 元素是否存在/可见：`page.locator('.xxx').isVisible()`
- 截图：`page.screenshot({ path: '/tmp/name.png' })`
- 读取页面 HTML：`page.content()` 或 `page.evaluate(() => ...)`

