# X6 流程图编辑器

基于 **AntV X6 3.x + Vue 2.x** 构建的可视化流程图编辑器，支持自定义 Vue 节点渲染、节点连线编辑、撤销重做、缩略图导航等功能。

## 功能特性

### 1. 自定义 Vue 节点
- ✅ 基于 `@antv/x6-vue-shape` 3.x 实现 Vue 组件渲染为节点（`AgentNode.vue`）
- ✅ 节点支持自定义图标、标签、状态色
- ✅ 节点数据变更通过 `change:data` 事件驱动视图更新
- ✅ 节点右上角操作按钮（编辑/删除）

### 2. 节点面板（左侧）
- ✅ 节点类型列表，支持拖拽到画布创建节点
- ✅ 节点类型可在 `src/config/nodeConfig.js` 中配置

### 3. 画布（中间）
- ✅ 基于 AntV X6 3.x 渲染
- ✅ 支持节点拖拽、连线、框选
- ✅ 快速连接：从连接桩拖拽创建连线
- ✅ 平行连线自动避让（避免重叠）
- ✅ 全局浮动菜单（节点/连线操作）

### 4. 属性面板（右侧）
- ✅ 可拖拽调整宽度
- ✅ 显示/编辑选中节点或连线的属性
- ✅ 节点名称编辑实时同步到画布

### 5. 连线（Edge）功能
- ✅ 自定义连线标签
- ✅ 连线标签可编辑
- ✅ 连线删除按钮（鼠标悬停时显示）
- ✅ 连线样式可配置（`src/config/edgeConfig.js`）

### 6. 撤销 / 重做
- ✅ 基于 X6 History 插件
- ✅ 过滤无关操作（端口显隐、连线 vertices 变化、tools 变化）
- ✅ 工具栏撤销/重做按钮

### 7. 画布导航
- ✅ **缩放控件**（`ZoomControls.vue`）：放大/缩小、显示当前缩放比例、输入百分比跳转
- ✅ **自适应**：缩放+平移，让所有内容完整显示在视口中并居中（使用 `zoomToFit`）
- ✅ **回到中心**：保持当前缩放，平移画布使内容居中（使用 `centerContent`）
- ✅ **缩略图**（Minimap）：右下角实时预览，支持点击导航，可折叠/展开

### 8. 编辑/查看模式切换
- ✅ 点击工具栏「查看/编辑」按钮切换只读/编辑模式
- ✅ 编辑模式下：可拖拽节点、连线、框选、编辑属性、撤销重做
- ✅ 查看模式下：仅可查看节点内容和连线关系，编辑相关按钮自动隐藏
- ✅ 查看模式下右键菜单支持「查看数据」，以只读表单展示节点自定义数据
- ✅ 撤销/重做/重置按钮在查看模式下自动隐藏

### 9. 其他
- ✅ 节点框选功能
- ✅ 连线标签双击编辑

## TODO（待开发功能）

以下功能按计划后续开发：

- [ ] **1. 左侧基础节点动态新增** — 支持在左侧节点面板中动态添加新的基础节点类型（目前 sampleNodes 写死）
- [ ] **2. 撤销操作批量还原** — 框选复制出来的多节点/连线，撤销时一次性还原，而非逐个还原
- [x] **3. 只读/编辑模式切换**：支持切换画布为只读模式（不可编辑节点/连线）和编辑模式


## 技术栈

| 依赖包 | 版本 | 说明 |
|--------|------|------|
| `vue` | ^2.6.14 | Vue 2.x 框架 |
| `@antv/x6` | ^3.1.7 | 流程图核心库（3.x） |
| `@antv/x6-vue-shape` | ^3.0.2 | Vue 节点渲染（3.x） |
| `element-ui` | ^2.15.14 | UI 组件库 |
| `vue-template-compiler` | ^2.6.14 | Vue 模板编译 |

## 快速开始

### 安装依赖
```bash
cd x6-flow-editor
npm install
```

### 启动开发服务器
```bash
npm run dev
```
启动后访问 `http://localhost:8080`

### 构建生产版本
```bash
npm run build
```
构建产物在 `dist/` 目录下。

## 项目结构

```
x6-flow-editor/
├── public/
│   └── index.html              # HTML 入口
├── src/
│   ├── main.js                 # Vue 入口文件
│   ├── App.vue                 # 根组件
│   ├── components/
│   │   ├── FlowEditor.vue      # 主编辑器组件（核心）
│   │   ├── AgentNode.vue       # 自定义 Vue 节点组件
│   │   ├── NodeItem.vue        # 节点面板中的节点项组件
│   │   ├── ZoomControls.vue    # 缩放控件组件
│   │   └── MinimapPanel.vue   # 缩略图面板组件
│   ├── config/
│   │   ├── nodeConfig.js       # 节点类型配置
│   │   └── edgeConfig.js       # 连线配置
│   └── utils/
│       └── graphHelper.js      # X6 Graph 初始化及工具函数
├── package.json
├── vue.config.js
└── README.md
```

## 使用说明

### 添加节点
从左侧「节点类型」面板拖拽节点到画布。

### 连接节点
- 鼠标悬停到节点边缘，出现连接桩后拖拽到目标节点
- 或使用快速连接：从连接桩拖拽创建连线

### 编辑节点
1. 点击节点选中
2. 在右侧属性面板中编辑节点名称等属性
3. 按回车或点击确认保存

### 编辑连线标签
双击连线上的标签文字，在属性面板中修改。

### 撤销/重做
点击工具栏的撤销/重做按钮，或使用键盘快捷键（待开发）。

### 缩放控制
- 点击 `+` / `-` 按钮缩放
- 直接在输入框中输入百分比（如 `75`）后回车
- 点击「自适应」自动缩放使内容完整显示并居中
- 点击「回到中心」保持缩放比例，平移使内容居中

### 缩略图
右下角缩略图可快速导航，点击右上角箭头可折叠/展开。

## 配置说明

### 节点类型配置（`src/config/nodeConfig.js`）
```javascript
// 示例：添加自定义节点类型
{
  type: 'my-node',
  label: '我的节点',
  icon: '⚙',
  ports: 4,  // 连接桩个数
  data: {
    // 自定义数据
  }
}
```

### 连线配置（`src/config/edgeConfig.js`）
可配置连线样式、箭头、标签位置等。

## 浏览器支持

- Chrome ≥ 80
- Firefox ≥ 75
- Safari ≥ 13
- Edge ≥ 80

## 常见问题

### 1. 节点名称编辑后画布不更新？
确保使用 `node.setData({ field: value })` 直接更新字段，X6 会自动触发 `change:data` 事件。避免先获取 data 引用再修改。

### 2. 撤销历史中出现了鼠标悬停操作？
已通过 `beforeAddCommand` 过滤了 `ports`、`vertices`、`tools` 变化，确保撤销历史只记录实际编辑操作。

### 3. 拖拽节点不生效？
确保浏览器支持 HTML5 Drag & Drop API，并使用现代浏览器访问。

## 开发参考

- [AntV X6 官方文档](https://x6.antv.antgroup.com/)
- [AntV X6 Vue Shape](https://x6.antv.antgroup.com/tutorial/intermediate/vue-node.html)
- [Element UI 文档](https://element.eleme.io/#/zh-CN/component/installation)

## License

MIT
