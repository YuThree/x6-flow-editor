<template>
  <div class="flow-editor">
    <!-- 顶部工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <h3 class="editor-title">流程图编辑器</h3>
      </div>
      <div class="toolbar-center">
        <el-button
          v-if="!viewMode"
          size="small"
          :type="rubberBandActive ? 'primary' : 'default'"
          icon="el-icon-thumb"
          @click="toggleRubberBand"
        >
          框选
        </el-button>
        <el-button size="small" icon="el-icon-rank" @click="handleCenterCanvas">
          回到中心
        </el-button>
        <el-button size="small" icon="el-icon-full-screen" @click="handleFitToContent">
          自适应
        </el-button>
        <el-divider direction="vertical" />
        <el-button
          v-if="!viewMode"
          size="small"
          :disabled="!canUndo"
          icon="el-icon-back"
          @click="handleUndo"
        >
          撤销
        </el-button>
        <el-button
          v-if="!viewMode"
          size="small"
          :disabled="!canRedo"
          icon="el-icon-right"
          @click="handleRedo"
        >
          重做
        </el-button>
      </div>
      <div class="toolbar-right">
        <el-button size="small" icon="el-icon-upload2" @click="handleViewData">
          导入导出
          <span style="font-size:11px;color:#999;margin-left:2px">JSON</span>
        </el-button>
        <el-button
          v-if="!viewMode"
          size="small"
          icon="el-icon-refresh"
          @click="handleReset"
        >
          重置
        </el-button>
        <el-button
          size="small"
          :type="viewMode ? 'warning' : 'success'"
          :icon="viewMode ? 'el-icon-edit' : 'el-icon-view'"
          @click="toggleViewMode"
        >
          {{ viewMode ? '编辑' : '查看' }}
        </el-button>
      </div>
    </div>

    <!-- 主内容区域 -->
    <div class="editor-content">
      <!-- 左侧节点面板 -->
      <div v-show="!viewMode" class="node-panel" :style="{ width: nodePanelWidth + 'px' }">
        <div class="panel-title">节点类型</div>
        <div
          v-for="(nodeType, index) in nodeTypes"
          :key="index"
          class="node-template"
          draggable="true"
          @dragstart="handleDragStart($event, nodeType)"
        >
          <span class="node-icon">{{ nodeType.icon }}</span>
          <span class="node-label">{{ nodeType.label }}</span>
        </div>
      </div>

      <!-- 左面板拖拽手柄 -->
      <div v-show="!viewMode" class="resize-handle left-handle" @mousedown="startResize('left', $event)" />

      <!-- 画布容器（用 wrapper 包裹以便绝对定位 overlay） -->
      <div class="canvas-wrapper">
        <div ref="graphContainer" class="graph-container" @dragover.prevent="handleDragOver" @drop="handleDrop">
        </div>
        <!-- 缩放控件 - 画布左下角 -->
        <div v-if="graph" class="zoom-controls-floating">
          <ZoomControls :graph="graph" @fitToContent="handleFitToContent" @centerCanvas="handleCenterCanvas" />
        </div>
        <!-- 缩略图 - 画布右下角 -->
        <MinimapPanel ref="minimapPanel" v-if="graph" :graph="graph" />
      </div>

      <!-- 右面板拖拽手柄 -->
      <div v-show="!viewMode" class="resize-handle right-handle" @mousedown="startResize('right', $event)" />

      <!-- 右侧属性面板 -->
      <div v-show="!viewMode" class="property-panel" :style="{ width: propertyPanelWidth + 'px' }">
        <div class="panel-title">属性面板</div>
        <div v-if="selectedNodeId" class="node-properties">
          <div class="property-item">
            <label>节点 ID</label>
            <span>{{ selectedNodeId }}</span>
          </div>
          <div class="property-item">
            <label>节点名称</label>
            <el-input ref="labelInput" v-model="editLabel" size="small" @change="updateNodeLabel" @blur="updateNodeLabel" />
          </div>
          <div class="property-item">
            <label>节点类型</label>
            <span>{{ selectedNodeTypeText }}</span>
          </div>
          <div class="property-item">
            <label>位置</label>
            <span>{{ selectedNodePosText }}</span>
          </div>

          <!-- 自定义数据编辑区域 -->
          <div class="property-section">
            <div class="section-title">自定义数据</div>
            <div v-if="customFields.length === 0" class="empty-tip">暂无自定义字段</div>
            <draggable
              v-model="customFields"
              tag="div"
              handle=".field-drag-handle"
              @end="syncCustomFields"
            >
              <div v-for="(field, index) in customFields" :key="index" class="custom-field-card">
                <div class="field-card-header">
                  <span class="field-drag-handle" style="cursor:grab;margin-right:6px;color:#bbb">⠿</span>
                  <span class="field-index">字段 {{ index + 1 }}</span>
                  <el-button type="text" size="mini" icon="el-icon-delete" style="color:#F56C6C" @click="removeCustomField(index)">删除</el-button>
                </div>
                <div class="field-form-grid">
                  <div class="field-form-item">
                    <label>中文名</label>
                    <el-input v-model="field.label" size="mini" placeholder="展示名称" @input="syncCustomFields" />
                  </div>
                  <div class="field-form-item">
                    <label>字段码</label>
                    <el-input v-model="field.key" size="mini" placeholder="数据标识" @input="syncCustomFields" />
                  </div>
                  <div class="field-form-item">
                    <label>类型</label>
                    <el-select v-model="field.type" size="mini" @change="onFieldTypeChange(index)">
                      <el-option label="文本" value="text" />
                      <el-option label="多行文本" value="textarea" />
                      <el-option label="日期" value="date" />
                      <el-option label="下拉选择" value="select" />
                      <el-option label="单选" value="radio" />
                      <el-option label="多选" value="checkbox" />
                    </el-select>
                  </div>
                  <div v-if="['select','radio','checkbox'].includes(field.type)" class="field-options-section">
                    <div class="options-header">
                      <span>选项</span>
                      <el-button size="mini" type="text" icon="el-icon-plus" @click="addFieldOption(index)">新增选项</el-button>
                    </div>
                    <draggable
                      v-model="field.options"
                      tag="div"
                      handle=".option-drag-handle"
                      :empty-insert-threshold="10"
                    >
                      <div v-for="(opt, oi) in (field.options || [])" :key="oi" class="option-row">
                        <span class="option-drag-handle" style="cursor:grab;margin-right:4px;color:#bbb;font-size:12px">⠿</span>
                        <el-input v-model="opt.label" size="mini" placeholder="选项名" style="width:42%" @input="syncCustomFields" />
                        <el-input v-model="opt.value" size="mini" placeholder="选项值" style="width:42%" @input="syncCustomFields" />
                        <el-button type="text" size="mini" icon="el-icon-close" style="color:#F56C6C" @click="removeFieldOption(index, oi)" />
                      </div>
                    </draggable>
                  </div>
                </div>
              </div>
            </draggable>
            <div class="custom-data-toolbar" style="margin-top:8px">
              <el-button size="mini" type="primary" plain icon="el-icon-plus" @click="addCustomField">新增字段</el-button>
            </div>
          </div>
        </div>
        <div v-else class="empty-tip">
          请选择一个节点
        </div>
      </div>
    </div>

      <!-- 底部状态栏 -->
    <div class="status-bar">
      <div class="status-left">
        <span>节点数: {{ nodeCount }}</span>
        <span>连线数: {{ edgeCount }}</span>
        <span>缩放: {{ zoomPercent }}%</span>
      </div>
      <div class="status-right">
        <span v-if="viewMode">仅支持缩放、平移画布，不可编辑</span>
        <span v-else>快捷键: Delete删除 | Ctrl+C复制 | Ctrl+V粘贴 | Ctrl+Z撤销 | Ctrl+Shift+Z重做</span>
      </div>
    </div>

    <!-- 全局节点下拉菜单（fixed 定位，脱离 SVG 层叠上下文，始终在最上层） -->
    <div
      v-if="nodeMenuVisible"
      class="global-node-menu"
      :style="{ left: nodeMenuX + 'px', top: nodeMenuY + 'px' }"
      v-click-outside="closeNodeMenu"
    >
      <div
        v-for="item in nodeMenuItems"
        :key="item.action"
        class="dropdown-item"
        @click.stop="onGlobalMenuClick(item)"
      >
        <i :class="item.icon"></i>
        <span>{{ item.label }}</span>
      </div>
    </div>

    <!-- 查看/导入/导出数据 Dialog -->
    <el-dialog title="流程图数据" :visible.sync="dataDialogVisible" width="760px" top="5vh" @close="onDataDialogClose">
      <div style="margin-bottom:8px;display:flex;gap:8px;">
        <el-button size="small" icon="el-icon-upload2" @click="triggerImportJson">导入 JSON 文件</el-button>
      </div>
      <el-input
        type="textarea"
        v-model="jsonDataText"
        :rows="22"
        placeholder='请将 JSON 数据粘贴到此处，或点击「导入 JSON 文件」上传'
        style="font-family: monospace; font-size: 12px;"
      />
      <input
        ref="jsonFileInput"
        type="file"
        accept=".json,application/json"
        style="display:none"
        @change="handleJsonFileImport"
      />
      <span slot="footer">
        <el-button size="small" type="success" icon="el-icon-check" @click="applyJsonData">应用并重绘</el-button>
        <el-button size="small" type="primary" @click="handleExportJsonData">导出文件</el-button>
        <el-button size="small" @click="dataDialogVisible = false">关闭</el-button>
      </span>
    </el-dialog>

    <!-- 连线样式编辑 Dialog -->
    <el-dialog title="编辑连线样式" :visible.sync="edgeStyleDialogVisible" width="480px" :close-on-click-modal="false" @close="editingEdgeId = ''">
      <el-form label-width="80px" size="small">
        <el-form-item label="标签文字">
          <el-input v-model="edgeForm.label" placeholder="请输入连线标签" />
        </el-form-item>
        <el-form-item label="线条颜色">
          <el-color-picker v-model="edgeForm.color" show-alpha :active-change="false" />
        </el-form-item>
        <el-form-item label="线条样式">
          <el-radio-group v-model="edgeForm.lineType">
            <el-radio label="solid">实线</el-radio>
            <el-radio label="dashed">虚线</el-radio>
            <el-radio label="dotted">点线</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="线条粗细">
          <el-input-number v-model="edgeForm.lineWidth" :min="1" :max="10" :step="0.5" />
          <span style="margin-left: 8px; color: #999;">px</span>
        </el-form-item>
        <el-form-item label="箭头类型">
          <el-radio-group v-model="edgeForm.arrowType">
            <el-radio label="none">无</el-radio>
            <el-radio label="classic">经典</el-radio>
            <el-radio label="block">方块</el-radio>
            <el-radio label="diamond">菱形</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="edgeStyleDialogVisible = false">取消</el-button>
        <el-button size="small" type="primary" @click="applyEdgeStyle">确定</el-button>
      </span>
    </el-dialog>

    <!-- 节点数据录入 Dialog -->
    <el-dialog title="节点数据录入" :visible.sync="dataEntryDialogVisible" width="520px" :close-on-click-modal="false" @close="closeDataEntryDialog">
      <div v-if="dataEntryFields.length === 0" class="empty-tip">请先在右侧「自定义数据」中配置字段</div>
      <el-form v-else label-width="80px" size="small">
        <el-form-item v-for="(field, index) in dataEntryFields" :key="index" :label="field.label || field.key">
          <el-input
            v-if="field.type === 'text'"
            v-model="dataEntryForm[field.key]"
            :placeholder="'请输入' + (field.label || field.key)"
          />
          <el-input
            v-else-if="field.type === 'textarea'"
            v-model="dataEntryForm[field.key]"
            type="textarea"
            :rows="3"
            :placeholder="'请输入' + (field.label || field.key)"
          />
          <el-date-picker
            v-else-if="field.type === 'date'"
            v-model="dataEntryForm[field.key]"
            type="date"
            style="width:100%"
            placeholder="选择日期"
          />
          <el-select
            v-else-if="field.type === 'select'"
            v-model="dataEntryForm[field.key]"
            placeholder="请选择"
            style="width:100%"
          >
            <el-option v-for="(opt, oi) in (field.options || [])" :key="oi" :label="opt.label" :value="opt.value" />
          </el-select>
          <el-radio-group v-else-if="field.type === 'radio'" v-model="dataEntryForm[field.key]">
            <el-radio v-for="(opt, oi) in (field.options || [])" :key="oi" :label="opt.value">{{ opt.label }}</el-radio>
          </el-radio-group>
          <el-checkbox-group v-else-if="field.type === 'checkbox'" v-model="dataEntryForm[field.key]">
            <el-checkbox v-for="(opt, oi) in (field.options || [])" :key="oi" :label="opt.value">{{ opt.label }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dataEntryDialogVisible = false">取消</el-button>
        <el-button size="small" type="primary" @click="saveDataEntry">保存</el-button>
      </span>
    </el-dialog>

    <!-- 节点数据查看 Dialog（查看模式下只读展示） -->
    <el-dialog :title="viewDataNodeLabel + ' - 数据查看'" :visible.sync="viewDataVisible" width="520px" :close-on-click-modal="false">
      <div v-if="viewDataFields.length === 0" class="empty-tip">该节点暂无自定义数据</div>
      <el-form v-else label-width="80px" size="small">
        <el-form-item v-for="(field, index) in viewDataFields" :key="index" :label="field.label || field.key">
          <el-tag v-if="viewDataForm[field.key] === '' || viewDataForm[field.key] === undefined || viewDataForm[field.key] === null" size="mini">未填写</el-tag>
          <span v-else-if="field.type === 'text' || field.type === 'textarea'">{{ viewDataForm[field.key] }}</span>
          <el-date-picker v-else-if="field.type === 'date'" :value="viewDataForm[field.key]" disabled style="width:100%" />
          <el-select v-else-if="field.type === 'select'" :value="viewDataForm[field.key]" disabled style="width:100%">
            <el-option v-for="(opt, oi) in (field.options || [])" :key="oi" :label="opt.label" :value="opt.value" />
          </el-select>
          <el-radio-group v-else-if="field.type === 'radio'" :value="viewDataForm[field.key]">
            <el-radio v-for="(opt, oi) in (field.options || [])" :key="oi" :label="opt.value">{{ opt.label }}</el-radio>
          </el-radio-group>
          <el-checkbox-group v-else-if="field.type === 'checkbox'" :value="viewDataForm[field.key]">
            <el-checkbox v-for="(opt, oi) in (field.options || [])" :key="oi" :label="opt.value">{{ opt.label }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="viewDataVisible = false">关闭</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import ZoomControls from './ZoomControls.vue'
import MinimapPanel from './MinimapPanel.vue'
import {
  createGraph,
  addNode,
  addEdge,
  getNodeData
} from '../utils/graphHelper'
import draggable from 'vuedraggable'
import { sampleNodes, defaultDropdownMenus } from '../config/nodeConfig'
import { sampleEdges } from '../config/edgeConfig'

export default {
  name: 'FlowEditor',

  components: {
    ZoomControls,
    MinimapPanel,
    draggable
  },

  data() {
    return {
      // X6 Graph 实例（不在响应式中）
      graph: null,
      // 当前选中节点 ID
      selectedNodeId: null,
      // 节点计数
      nodeCount: 0,
      edgeCount: 0,
      // 缩放百分比
      zoomPercent: 100,
      // 面板宽度
      nodePanelWidth: 180,
      propertyPanelWidth: 240,
      // 节点名称编辑
      editLabel: '',
      // 选中节点位置（data 属性，node:moveend 时更新，避免 computed 不响应）
      selectedNodePosText: '',
      // 查看数据 Dialog
      dataDialogVisible: false,
      jsonDataText: '',
      // 连线样式编辑 Dialog
      edgeStyleDialogVisible: false,
      editingEdgeId: '',
      edgeForm: {
        label: '',
        color: '#A2B1C3',
        lineType: 'solid',    // solid | dashed | dotted
        lineWidth: 1,
        arrowType: 'classic'   // none | classic | block | diamond
      },
      // 自定义数据字段（节点 data.customFields 的本地副本）
      customFields: [],
      // 剪贴板（支持多个节点，存储相对位置）
      clipboard: null,
      // 剪贴板中的连线（框选复制时存储节点间连线）
      clipboardEdges: [],
      // 剪贴板中节点包围盒的左上角（用于粘贴定位）
      clipboardBaseX: 0,
      clipboardBaseY: 0,
      // 粘贴次数计数（用于累计偏移）
      pasteCount: 0,
      // 框选模式
      rubberBandActive: false,
      // 撤销/重做可用状态
      canUndo: false,
      canRedo: false,
      // 查看/编辑模式切换
      viewMode: false,
      // 全局节点下拉菜单状态（脱离 SVG 层叠上下文）
      nodeMenuVisible: false,
      nodeMenuX: 0,
      nodeMenuY: 0,
      nodeMenuItems: [],
      nodeMenuNodeData: null,
      // 节点类型列表
      nodeTypes: [
        { type: 'start', label: '开始节点', icon: '▶' },
        { type: 'process', label: '处理节点', icon: '⚙' },
        { type: 'decision', label: '判断节点', icon: '◆' },
        { type: 'end', label: '结束节点', icon: '⏹' }
      ],
      // 节点数据录入 Dialog
      dataEntryDialogVisible: false,
      dataEntryNodeId: '',
      dataEntryFields: [],
      dataEntryForm: {},
      // 查看数据 Dialog（查看模式下只读展示）
      viewDataVisible: false,
      viewDataNodeId: '',
      viewDataNodeLabel: '',
      viewDataFields: [],
      viewDataForm: {}
    }
  },

  computed: {
    // 选中节点的类型文本
    selectedNodeTypeText() {
      const node = this.getSelectedNode()
      if (!node) return ''
      return getNodeData(node).nodeType || ''
    }
  },

  // ===================== 监听 =====================
  watch: {
    // 面板宽度变化时，通知 X6 重新计算画布大小
    nodePanelWidth() {
      this.$nextTick(() => {
        if (this.graph) this.graph.resize()
      })
    },
    propertyPanelWidth() {
      this.$nextTick(() => {
        if (this.graph) this.graph.resize()
      })
    }
  },

  mounted() {
    this.initGraph()
    this.loadSampleData()
    this.bindEvents()
    this.bindKeyboard()
    // 监听缩放变化，更新状态栏百分比
    if (this.graph) {
      this.graph.on('scale', ({ sx }) => {
        this.zoomPercent = Math.round(sx * 100)
      })
      // 监听 history 变化，更新撤销/重做按钮状态
      this.graph.on('history:change', () => {
        this.updateUndoRedoState()
      })
      // 初始化按钮状态
      this.$nextTick(() => this.updateUndoRedoState())
    }
    // 窗口缩放时通知 X6 重新计算画布大小
    this._onResize = () => {
      if (this.graph) this.graph.resize()
    }
    window.addEventListener('resize', this._onResize)
  },

  beforeDestroy() {
    this.unbindKeyboard()
    // 移除窗口缩放监听
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize)
    }
    if (this.graph) {
      this.graph.dispose()
    }
  },

  methods: {
    // ===================== 工具方法 =====================

    /**
     * 获取当前选中的节点原始实例（不经过 Vue 响应式代理）
     */
    getSelectedNode() {
      if (!this.graph || !this.selectedNodeId) return null
      return this.graph.getCellById(this.selectedNodeId)
    },

    /**
     * 更新选中节点的位置文本
     */
    updateSelectedNodePos(node) {
      if (!node) return
      const pos = node.getPosition()
      this.selectedNodePosText = `X: ${Math.round(pos.x)}, Y: ${Math.round(pos.y)}`
    },

    // ===================== 初始化 =====================

    /**
     * 初始化 X6 画布
     */
    initGraph() {
      const container = this.$refs.graphContainer

      // 创建 Graph 实例
      this.graph = createGraph(container, {
        width: container.clientWidth,
        height: container.clientHeight
      })

      // 挂载到 window 方便调试
      window.__x6_graph_instance = this.graph

      console.log('✅ X6 Graph 初始化成功')
    },

    /**
     * 加载示例数据
     */
    loadSampleData() {
      if (!this.graph) return

      // 添加示例节点
      sampleNodes.forEach(nodeData => {
        addNode(this.graph, nodeData)
      })

      // 添加示例连线（使用 addEdge 包装函数，支持 sourcePort/targetPort）
      sampleEdges.forEach(edgeData => {
        addEdge(this.graph, edgeData)
      })

      this.updateCounts()
      console.log('✅ 示例数据加载完成')
    },

    // ===================== 事件绑定 =====================

    /**
     * 绑定画布事件
     */
    bindEvents() {
      if (!this.graph) return

      // 节点选中
      this.graph.on('node:selected', ({ node }) => {
        if (this.graph.isViewMode) {
          // 查看模式下立即清除选中
          this.graph.resetSelection()
          return
        }
        this.selectedNodeId = node.id
        this.editLabel = getNodeData(node).label || ''
        this.updateSelectedNodePos(node)
        // 加载自定义数据字段
        this.loadCustomFields(node)
        this.closeNodeMenu()
      })

      // 节点位置变化时，更新属性面板位置显示
      this.graph.on('cell:change:position', ({ cell }) => {
        if (cell.isNode() && cell.id === this.selectedNodeId) {
          this.updateSelectedNodePos(cell)
        }
      })

      // 点击空白取消选中
      this.graph.on('blank:click', () => {
        this.selectedNodeId = null
        this.editLabel = ''
        this.closeNodeMenu()
      })

      // cell 选中（连线选中）— 查看模式下立即清除
      this.graph.on('cell:selected', () => {
        if (this.graph.isViewMode) {
          this.graph.resetSelection()
        }
      })

      // 节点删除
      this.graph.on('node:removed', () => {
        this.selectedNodeId = null
        this.editLabel = ''
        this.updateCounts()
      })

      // 连线增删
      this.graph.on('edge:added', () => this.updateCounts())
      this.graph.on('edge:removed', () => this.updateCounts())

      // 缩放变化
      this.graph.on('scale', ({ sx }) => {
        this.zoomPercent = Math.round(sx * 100)
      })

      // 节点菜单打开（全局浮动菜单，脱离 SVG 层叠上下文）
      this.graph.on('node:menu:open', ({ x, y, menus, nodeData }) => {
        this.nodeMenuX = x
        this.nodeMenuY = y
        this.nodeMenuItems = menus
        this.nodeMenuNodeData = nodeData
        this.nodeMenuVisible = true
      })

      // 节点菜单点击
      this.graph.on('node:menu:click', (data) => {
        this.handleNodeMenuClick(data)
      })

      // 快速连接（自定义按钮触发）
      this.graph.on('node:quick-connect', ({ nodeId, portId }) => {
        this.handleQuickConnect(nodeId, portId)
      })

      // 节点双击编辑标签
      this.graph.on('node:dblclick', ({ node }) => {
        if (this.graph.isViewMode) return
        this.selectedNodeId = node.id
        this.editLabel = getNodeData(node).label || ''
        this.$nextTick(() => {
          const input = document.querySelector('.property-panel .el-input__inner')
          if (input) input.focus()
        })
      })

      // 连线单击，打开样式编辑弹窗
      this.graph.on('edge:click', ({ edge }) => {
        if (this.graph.isViewMode) return
        this.openEdgeStyleDialog(edge)
      })
    },

    /**
     * 绑定键盘快捷键
     */
    bindKeyboard() {
      this._onKeyDown = (e) => {
        if (!this.graph) return
        // 查看模式下禁用所有快捷键
        if (this.graph.isViewMode) return

        // 忽略在输入框中的按键
        const tag = e.target.tagName.toLowerCase()
        if (tag === 'input' || tag === 'textarea') return

        // 忽略在弹窗(Dialog/MessageBox)中的按键，让系统默认行为生效（如复制文本）
        if (e.target.closest('.el-dialog, .el-message-box')) return

        // 只在画布容器内获得焦点时拦截快捷键，其他区域保留系统默认行为
        const graphContainer = this.$refs.graphContainer
        const activeEl = document.activeElement
        const isGraphFocused = graphContainer && (
          activeEl === graphContainer ||
          graphContainer.contains(activeEl) ||
          e.target.closest('.graph-container')
        )
        if (!isGraphFocused) return

        const isCtrl = e.ctrlKey || e.metaKey

        // Delete / Backspace 删除选中元素
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault()
          this.handleDeleteSelected()
        }

        // Ctrl+C 复制
        if (isCtrl && e.key === 'c') {
          e.preventDefault()
          this.handleCopy()
        }

        // Ctrl+V 粘贴
        if (isCtrl && e.key === 'v') {
          e.preventDefault()
          this.handlePaste()
        }

        // Ctrl+Z 撤销
        if (isCtrl && e.key === 'z') {
          e.preventDefault()
          this.handleUndo()
        }

        // Ctrl+Shift+Z 或 Ctrl+Y 重做
        if ((isCtrl && e.shiftKey && e.key === 'z') || (isCtrl && e.key === 'y')) {
          e.preventDefault()
          this.handleRedo()
        }

        // Ctrl+A 全选
        if (isCtrl && e.key === 'a') {
          e.preventDefault()
          this.graph.selectAll()
        }
      }

      document.addEventListener('keydown', this._onKeyDown)
    },

    /**
     * 解绑键盘事件
     */
    unbindKeyboard() {
      if (this._onKeyDown) {
        document.removeEventListener('keydown', this._onKeyDown)
      }
    },

    // ===================== 节点操作 =====================

    /**
     * 关闭全局节点下拉菜单
     */
    closeNodeMenu() {
      this.nodeMenuVisible = false
    },

    /**
     * 全局菜单项点击
     */
    onGlobalMenuClick(item) {
      this.closeNodeMenu()
      this.handleNodeMenuClick({
        action: item.action,
        nodeData: this.nodeMenuNodeData
      })
    },

    /**
     * 处理节点菜单点击
     */
    handleNodeMenuClick(data) {
      const { action, nodeData } = data

      switch (action) {
        case 'edit':
          this.openDataEntryDialog(nodeData.id)
          break
        case 'delete':
          this.graph.removeNode(nodeData.id)
          this.selectedNodeId = null
          this.editLabel = ''
          this.$message.success('节点已删除')
          this.updateCounts()
          break
        case 'setPorts':
          this.handleSetPorts(nodeData.id)
          break
        case 'copy':
          this.handleCopyNode(nodeData)
          break
        case 'viewData':
          this.openViewDataDialog(nodeData.id)
          break
        default:
          console.log('未知操作:', action)
      }
    },

    /**
     * 设置连接桩（动态控制每个方向的数量，均匀分布）
     */
    handleSetPorts(nodeId) {
      if (!this.graph) return
      const node = this.graph.getCellById(nodeId)
      if (!node) return

      // 统计当前各方向连接桩数量
      const ports = node.getPorts()
      const current = { left: 0, right: 0, top: 0, bottom: 0 }
      ports.forEach(p => {
        if (p.group && current[p.group] !== undefined) current[p.group]++
      })

      this.$msgbox({
        title: '设置连接桩',
        message: `
          <div style="padding: 8px 0;">
            <p style="margin-bottom: 12px; color: #666;">设置各方向连接桩数量（0~5）：</p>
            <div style="margin-bottom: 10px;">
              <label style="display:inline-block;width:50px;">左侧</label>
              <input id="port-cfg-left" type="number" min="0" max="5" value="${current.left}" style="width:60px;padding:4px;border:1px solid #dcdfe6;border-radius:4px;">
            </div>
            <div style="margin-bottom: 10px;">
              <label style="display:inline-block;width:50px;">右侧</label>
              <input id="port-cfg-right" type="number" min="0" max="5" value="${current.right}" style="width:60px;padding:4px;border:1px solid #dcdfe6;border-radius:4px;">
            </div>
            <div style="margin-bottom: 10px;">
              <label style="display:inline-block;width:50px;">顶部</label>
              <input id="port-cfg-top" type="number" min="0" max="5" value="${current.top}" style="width:60px;padding:4px;border:1px solid #dcdfe6;border-radius:4px;">
            </div>
            <div style="margin-bottom: 10px;">
              <label style="display:inline-block;width:50px;">底部</label>
              <input id="port-cfg-bottom" type="number" min="0" max="5" value="${current.bottom}" style="width:60px;padding:4px;border:1px solid #dcdfe6;border-radius:4px;">
            </div>
            <p style="margin-top: 8px; color: #999; font-size: 12px;">同一方向的多个连接桩会自动均匀分布。</p>
          </div>
        `,
        dangerouslyUseHTMLString: true,
        showCancelButton: true,
        confirmButtonText: '确定',
        cancelButtonText: '取消'
      }).then(() => {
        const readVal = (id) => {
          const el = document.getElementById(id)
          const v = el ? parseInt(el.value, 10) : 0
          return isNaN(v) ? 0 : Math.max(0, Math.min(5, v))
        }
        const cfg = {
          left: readVal('port-cfg-left'),
          right: readVal('port-cfg-right'),
          top: readVal('port-cfg-top'),
          bottom: readVal('port-cfg-bottom')
        }

        // 重新构建 ports.items（保留 groups 定义，只替换 items）
        const items = []
        Object.keys(cfg).forEach(group => {
          for (let i = 0; i < cfg[group]; i++) {
            items.push({ id: `port-${group}-${i}`, group })
          }
        })

        node.prop('ports/items', items)
        this.$message.success('连接桩已更新')
      }).catch(() => {})
    },

    /**
     * 快速连接（自定义按钮触发）
     * 从指定节点的输出桩连接到最近的节点的输入桩
     */
    handleQuickConnect(nodeId, portId) {
      if (!this.graph) return

      const sourceNode = this.graph.getCellById(nodeId)
      if (!sourceNode) return

      // 找到最近的节点作为目标
      const nodes = this.graph.getNodes()
      const sourcePos = sourceNode.getPosition()
      let minDist = Infinity
      let targetNode = null

      nodes.forEach(n => {
        if (n.id === nodeId) return
        const pos = n.getPosition()
        const dist = Math.sqrt(
          Math.pow(pos.x - sourcePos.x, 2) +
          Math.pow(pos.y - sourcePos.y, 2)
        )
        if (dist < minDist) {
          minDist = dist
          targetNode = n
        }
      })

      if (!targetNode) {
        this.$message.warning('没有可连接的节点')
        return
      }

      // 动态获取目标节点的第一个左侧连接桩
      let targetPortId = ''
      try {
        const targetPorts = targetNode.getPorts()
        const leftPort = targetPorts.find(p => p.group === 'left')
        targetPortId = leftPort ? leftPort.id : (targetPorts[0] || {}).id || ''
      } catch (e) {
        targetPortId = ''
      }

      // 创建连线
      addEdge(this.graph, {
        id: `edge-${Date.now()}`,
        source: nodeId,
        target: targetNode.id,
        sourcePort: portId,
        targetPort: targetPortId,
        label: '快速连接'
      })

      this.updateCounts()
      this.$message.success('已快速连接')
    },

    /**
     * 删除选中元素
     */
    handleDeleteSelected() {
      if (!this.graph) return
      const selected = this.graph.getSelectedCells()
      if (selected.length === 0) return

      selected.forEach(cell => {
        if (cell.isNode()) {
          this.graph.removeNode(cell.id)
        } else if (cell.isEdge()) {
          this.graph.removeEdge(cell.id)
        }
      })

      this.selectedNodeId = null
      this.editLabel = ''
      this.updateCounts()
      this.$message.success('已删除')
    },

    /**
     * 复制选中节点（支持多选）
     * 同时收集选中节点之间的连线，供粘贴时重建
     */
    handleCopy() {
      if (!this.graph) return
      const selected = this.graph.getSelectedCells().filter(c => c.isNode())
      if (selected.length === 0) {
        this.$message.warning('请先选择一个或多个节点')
        return
      }

      // 计算选中节点的包围盒，用于计算相对位置
      let minX = Infinity
      let minY = Infinity
      selected.forEach(node => {
        const pos = node.getPosition()
        minX = Math.min(minX, pos.x)
        minY = Math.min(minY, pos.y)
      })

      // 存储包围盒左上角，供粘贴时定位使用
      this.clipboardBaseX = minX
      this.clipboardBaseY = minY

      // 构建选中节点 ID 集合，用于过滤连线
      const selectedIds = new Set(selected.map(n => n.id))

      // 构建剪贴板数据（存储相对位置 + oldId）
      this.clipboard = selected.map(node => {
        const pos = node.getPosition()
        const size = node.getSize()
        return {
          oldId: node.id,
          data: { ...getNodeData(node) },
          width: size.width,
          height: size.height,
          relX: pos.x - minX,
          relY: pos.y - minY
        }
      })

      // 收集选中节点之间的连线
      // 使用 toJSON() 保存完整序列化数据，粘贴时完全还原
      this.clipboardEdges = []
      const allEdges = this.graph.getEdges()
      allEdges.forEach(edge => {
        const src = edge.getSource()
        const tgt = edge.getTarget()
        const sourceId = typeof src === 'object' && src.cell ? src.cell : src
        const targetId = typeof tgt === 'object' && tgt.cell ? tgt.cell : tgt
        if (selectedIds.has(sourceId) && selectedIds.has(targetId)) {
          // 保存完整 edge JSON，粘贴时完全还原（含 vertices/router/connector 等所有属性）
          this.clipboardEdges.push({
            edgeData: edge.toJSON()
          })
        }
      })

      this.pasteCount = 0
      const tip = selected.length === 1 ? '已复制 1 个节点' : `已复制 ${selected.length} 个节点`
      this.$message.success(tip)
    },

    /**
     * 粘贴节点（支持多选粘贴）
     * 同时重建剪贴板中存储的节点间连线
     */
    handlePaste() {
      if (!this.graph || !this.clipboard || this.clipboard.length === 0) {
        this.$message.warning('剪贴板为空')
        return
      }

      let baseX, baseY

      if (this.clipboard.length === 1) {
        // 单节点粘贴：用原偏移模式（在原位置附近偏移，方便对照编辑）
        this.pasteCount += 1
        const offset = this.pasteCount * 60
        baseX = this.clipboardBaseX + offset
        baseY = this.clipboardBaseY + offset
      } else {
        // 多节点粘贴：放到现有图形右侧空白区，避免连线交叉混乱
        const allNodes = this.graph.getNodes()
        if (allNodes.length > 0) {
          let maxX = -Infinity
          let minY = Infinity
          allNodes.forEach(n => {
            const pos = n.getPosition()
            const size = n.getSize()
            maxX = Math.max(maxX, pos.x + size.width)
            minY = Math.min(minY, pos.y)
          })
          // 每次多节点粘贴递增偏移，避免同位置重复粘贴
          this.pasteCount += 1
          const extraOffset = (this.pasteCount - 1) * 60
          baseX = maxX + 120 + extraOffset
          baseY = minY + extraOffset
        } else {
          this.pasteCount += 1
          baseX = 100 + (this.pasteCount - 1) * 60
          baseY = 100 + (this.pasteCount - 1) * 60
        }
      }

      const newIds = []
      const idMapping = {} // oldId -> newId

      this.clipboard.forEach((item, index) => {
        const newId = `node-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`
        if (item.oldId) {
          idMapping[item.oldId] = newId
        }
        addNode(this.graph, {
          id: newId,
          x: baseX + item.relX,
          y: baseY + item.relY,
          width: item.width,
          height: item.height,
          data: {
            ...item.data,
            label: this.clipboard.length === 1
              ? `${item.data.label} (副本)`
              : item.data.label
          }
        })
        newIds.push(newId)
      })

      // 粘贴后自动选中新节点
      this.graph.resetSelection()
      newIds.forEach(id => {
        const cell = this.graph.getCellById(id)
        if (cell) this.graph.select(cell)
      })

      // 重建连线：用 toJSON() 完整还原，只替换 source/target ID
      if (this.clipboardEdges && this.clipboardEdges.length > 0) {
        this.clipboardEdges.forEach(edgeInfo => {
          if (!edgeInfo.edgeData) return
          const edgeData = JSON.parse(JSON.stringify(edgeInfo.edgeData))

          // 替换 source（保留 port 信息）
          if (edgeData.source) {
            if (typeof edgeData.source === 'object' && edgeData.source.cell) {
              const newCell = idMapping[edgeData.source.cell]
              if (newCell) edgeData.source.cell = newCell
            } else if (idMapping[edgeData.source]) {
              edgeData.source = idMapping[edgeData.source]
            }
          }

          // 替换 target（保留 port 信息）
          if (edgeData.target) {
            if (typeof edgeData.target === 'object' && edgeData.target.cell) {
              const newCell = idMapping[edgeData.target.cell]
              if (newCell) edgeData.target.cell = newCell
            } else if (idMapping[edgeData.target]) {
              edgeData.target = idMapping[edgeData.target]
            }
          }

          // 生成新 ID 避免冲突
          edgeData.id = `edge-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

          // 用 graph.addEdge 完整还原，所有属性（vertices/router/connector）完全保留
          this.graph.addEdge(edgeData)
        })
      }

      this.updateCounts()
      this.$message.success(`已粘贴 ${this.clipboard.length} 个节点`)
    },

    /**
     * 复制指定节点（右键菜单调用，存入剪贴板）
     */
    handleCopyNode(nodeData) {
      if (!this.graph) return
      const node = this.graph.getCellById(nodeData.id)
      if (!node) return

      // 单节点复制时清空剪贴板连线，避免粘贴时带入旧连线
      this.clipboardEdges = []
      this.clipboard = [{
        oldId: node.id,
        data: { ...getNodeData(node) },
        width: node.getSize().width,
        height: node.getSize().height,
        relX: 0,
        relY: 0
      }]
      this.pasteCount = 0
      this.$message.success('已复制节点')
    },

    /**
     * 打开连线样式编辑弹窗
     */
    openEdgeStyleDialog(edge) {
      this.editingEdgeId = edge.id

      // 读取当前样式
      const attrs = edge.getAttrs() || {}
      const lineAttrs = attrs.line || {}

      // 标签
      const labels = edge.getLabels() || []
      this.edgeForm.label = (labels[0] && labels[0].attrs && labels[0].attrs.text && labels[0].attrs.text.text) || ''

      // 颜色
      this.edgeForm.color = lineAttrs.stroke || '#A2B1C3'

      // 粗细
      this.edgeForm.lineWidth = lineAttrs.strokeWidth || 1

      // 线型
      const dash = lineAttrs.strokeDasharray
      if (dash) {
        if (typeof dash === 'string') {
          if (dash.includes('2') || dash.startsWith('2')) {
            this.edgeForm.lineType = 'dotted'
          } else {
            this.edgeForm.lineType = 'dashed'
          }
        } else {
          this.edgeForm.lineType = 'dashed'
        }
      } else {
        this.edgeForm.lineType = 'solid'
      }

      // 箭头类型
      const marker = lineAttrs.targetMarker
      if (marker) {
        if (typeof marker === 'object' && marker.name) {
          this.edgeForm.arrowType = marker.name
        } else {
          this.edgeForm.arrowType = 'classic'
        }
      } else {
        this.edgeForm.arrowType = 'none'
      }

      this.edgeStyleDialogVisible = true
    },

    /**
     * 应用连线样式
     */
    applyEdgeStyle() {
      if (!this.editingEdgeId || !this.graph) return
      const edge = this.graph.getCellById(this.editingEdgeId)
      if (!edge || !edge.isEdge()) return

      // 线型 → strokeDasharray
      let dashArray = null
      if (this.edgeForm.lineType === 'dashed') {
        dashArray = '8,4'
      } else if (this.edgeForm.lineType === 'dotted') {
        dashArray = '2,4'
      }

      // 逐个设置 line 属性，避免 setAttrs 覆盖其他属性
      edge.attr('line/stroke', this.edgeForm.color)
      edge.attr('line/strokeWidth', this.edgeForm.lineWidth)
      edge.attr('line/strokeDasharray', dashArray)

      // 箭头类型
      if (this.edgeForm.arrowType === 'none') {
        edge.attr('line/targetMarker', null)
      } else {
        edge.attr('line/targetMarker', {
          name: this.edgeForm.arrowType,
          width: 10,
          height: 8
        })
      }

      // 设置标签
      if (this.edgeForm.label) {
        edge.setLabels([{
          attrs: {
            text: {
              text: this.edgeForm.label,
              fill: '#333',
              fontSize: 12,
              fontWeight: 400
            }
          }
        }])
      } else {
        edge.setLabels([])
      }

      this.$message.success('连线样式已更新')
      this.edgeStyleDialogVisible = false
      this.editingEdgeId = ''
    },

    // ===================== 拖拽 =====================

    /**
     * 处理拖拽开始
     */
    handleDragStart(event, nodeType) {
      event.dataTransfer.effectAllowed = 'copy'
      event.dataTransfer.setData('application/x6-node', JSON.stringify(nodeType))
    },

    /**
     * 处理拖拽悬停
     */
    handleDragOver(event) {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    },

    /**
     * 处理拖拽放置
     */
    handleDrop(event) {
      if (!this.graph) return
      event.preventDefault()

      const data = event.dataTransfer.getData('application/x6-node')
      if (!data) return

      try {
        const nodeType = JSON.parse(data)
        // X6 3.x 坐标转换：clientToGraphPoint 将视口坐标转为画布坐标
        const point = this.graph.coord.clientToGraphPoint(event.clientX, event.clientY)

        addNode(this.graph, {
          id: `node-${Date.now()}`,
          x: point.x - 100,
          y: point.y - 40,
          width: 200,
          height: 80,
          data: {
            label: nodeType.label,
            nodeType: nodeType.type,
            icon: nodeType.icon,
            dropdownMenus: defaultDropdownMenus
          }
        })

        this.updateCounts()
      } catch (err) {
        console.error('拖拽放置失败:', err)
        this.$message.error('放置节点失败')
      }
    },

    // ===================== 工具栏操作 =====================

    /**
     * 更新节点名称
     */
    updateNodeLabel() {
      const node = this.getSelectedNode()
      if (!node || !this.editLabel.trim()) return
      // 直接 setData 传入要更新的字段，X6 3.x 默认深合并
      // 注意：不要先 getNodeData() 再修改，因为 getData() 返回的是 store 内部引用，
      // 直接修改会导致 setData 时新旧数据相等，无法触发 change:data 事件
      node.setData({ label: this.editLabel.trim() })
    },

    /**
     * 回到画布中心
     * 保持当前缩放比例，平移画布使内容居中显示
     * 与"自适应"的区别：自适应会缩放+平移，回到中心只平移不改缩放
     */
    handleCenterCanvas() {
      if (!this.graph) return
      const container = this.$refs.graphContainer
      if (!container) return
      // 用 DOM 实际尺寸同步 X6 内部状态，确保 centerContent 计算准确
      this.graph.resize(container.clientWidth, container.clientHeight)
      this.graph.centerContent()
    },

    /**
     * 自适应展示全部图案
     * 使用 transform.zoomToFit：先缩放 fit 内容，再显式 centerPoint 居中
     */
    handleFitToContent() {
      if (!this.graph) return
      const container = this.$refs.graphContainer
      if (!container) return
      // 用 DOM 实际尺寸同步 X6 内部状态
      this.graph.resize(container.clientWidth, container.clientHeight)
      // zoomToFit = scale to fit + explicit centerPoint
      this.graph.transform.zoomToFit({
        padding: 60,
        maxScale: 3
      })
    },

    /**
     * 重置画布（完全清空，回到全新空白状态）
     */
    handleReset() {
      if (!this.graph) return
      this.$confirm('确定要重置画布吗？所有内容将被清空，且无法通过撤销恢复。', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        // 清空画布所有内容
        this.graph.clearCells()
        // 重置状态
        this.selectedNodeId = null
        this.editLabel = ''
        this.canUndo = false
        this.canRedo = false
        // 重置缩放和平移，回到默认视图
        this.graph.scale(1)
        this.graph.translate(0, 0)
        this.zoomPercent = 100
        this.$message.success('画布已重置，现在是全新空白画布')
      }).catch(() => {})
    },

    // ===================== 自定义数据操作 =====================

    /**
     * 从选中节点加载自定义数据字段
     */
    loadCustomFields(node) {
      if (!node || !node.isNode()) {
        this.customFields = []
        return
      }
      const data = getNodeData(node)
      const fields = data.customFields || []
      // 深拷贝，避免直接引用同一对象
      this.customFields = JSON.parse(JSON.stringify(fields))
      // 确保 checkbox 类型字段的 value 为数组
      this.customFields.forEach(f => {
        if (f.type === 'checkbox' && !Array.isArray(f.value)) {
          f.value = []
        }
        // 确保 options 存在
        if (!f.options) {
          f.options = []
        }
      })
    },

    /**
     * 新增自定义字段
     */
    addCustomField() {
      this.customFields.push({
        label: '',
        key: '',
        value: '',
        type: 'text',
        options: []
      })
      this.syncCustomFields()
    },

    /**
     * 删除自定义字段
     */
    removeCustomField(index) {
      this.customFields.splice(index, 1)
      this.syncCustomFields()
    },

    /**
     * 字段类型变更时的处理
     */
    onFieldTypeChange(index) {
      const field = this.customFields[index]
      if (!field) return
      // 切换为 checkbox 时，value 初始化为数组
      if (field.type === 'checkbox') {
        field.value = []
      } else if (['select', 'radio'].includes(field.type)) {
        field.value = ''
        if (!field.options) {
          field.options = []
        }
      } else {
        field.value = ''
        // 切换为非 select/radio/checkbox 时，清空 options
        field.options = []
      }
      this.syncCustomFields()
    },

    /**
     * 将 customFields 同步到节点 data
     */
    syncCustomFields() {
      const node = this.getSelectedNode()
      if (!node) return
      // 深拷贝，避免 Vue 响应式代理污染
      const fields = JSON.parse(JSON.stringify(this.customFields))
      node.setData({ customFields: fields })
    },

    /**
     * 为字段新增选项（select/radio/checkbox 类型）
     */
    addFieldOption(fieldIndex) {
      const field = this.customFields[fieldIndex]
      if (!field) return
      if (!field.options) {
        this.$set(field, 'options', [])
      }
      field.options.push({ label: '', value: '' })
      this.syncCustomFields()
    },

    /**
     * 删除字段的选项
     */
    removeFieldOption(fieldIndex, optIndex) {
      const field = this.customFields[fieldIndex]
      if (!field || !field.options) return
      field.options.splice(optIndex, 1)
      this.syncCustomFields()
    },

    // ===================== 节点数据录入弹框 =====================

    /**
     * 打开节点数据录入弹框
     * 根据 node.data.customFields 配置动态渲染输入项
     */
    openDataEntryDialog(nodeId) {
      const node = this.graph ? this.graph.getCellById(nodeId) : null
      if (!node || !node.isNode()) return

      this.dataEntryNodeId = nodeId
      const data = getNodeData(node)
      const fields = data.customFields || []

      // 过滤掉没有配置 key 的字段
      this.dataEntryFields = fields.filter(f => f.key && f.key.trim())

      // 初始化表单数据：从 node.data.customData 中读取已录入的值
      const customData = data.customData || {}
      const form = {}
      this.dataEntryFields.forEach(field => {
        if (field.type === 'checkbox') {
          form[field.key] = customData[field.key] || []
        } else {
          form[field.key] = customData[field.key] || ''
        }
      })
      this.dataEntryForm = form
      this.dataEntryDialogVisible = true
    },

    /**
     * 保存数据录入结果到节点 data.customData
     */
    saveDataEntry() {
      if (!this.dataEntryNodeId || !this.graph) return
      const node = this.graph.getCellById(this.dataEntryNodeId)
      if (!node || !node.isNode()) return

      // 构建 customData 对象（只保存有值的字段）
      const customData = {}
      this.dataEntryFields.forEach(field => {
        const key = field.key
        if (key && this.dataEntryForm.hasOwnProperty(key)) {
          customData[key] = this.dataEntryForm[key]
        }
      })

      node.setData({ customData })
      this.$message.success('数据已保存')
      this.dataEntryDialogVisible = false
      this.dataEntryNodeId = ''
      this.dataEntryFields = []
      this.dataEntryForm = {}
    },

    /**
     * 查看数据（查看模式下的只读展示）
     */
    openViewDataDialog(nodeId) {
      const node = this.graph ? this.graph.getCellById(nodeId) : null
      if (!node || !node.isNode()) return

      const data = getNodeData(node)
      const fields = data.customFields || []
      const customData = data.customData || {}

      // 构建只读表单数据
      this.viewDataFields = fields.filter(f => f.key && f.key.trim())
      this.viewDataForm = {}
      this.viewDataNodeId = nodeId
      this.viewDataNodeLabel = data.label || '未命名'
      this.viewDataFields.forEach(field => {
        if (field.type === 'checkbox') {
          this.viewDataForm[field.key] = customData[field.key] || []
        } else {
          this.viewDataForm[field.key] = customData[field.key] || ''
        }
      })
      this.viewDataVisible = true
    },

    /**
     * 关闭数据录入弹框，重置状态
     */
    closeDataEntryDialog() {
      this.dataEntryDialogVisible = false
      this.dataEntryNodeId = ''
      this.dataEntryFields = []
      this.dataEntryForm = {}
    },

    // ===================== 查看数据 =====================
    handleViewData() {
      if (!this.graph) return
      const data = this.graph.toJSON()
      this.jsonDataText = JSON.stringify(data, null, 2)
      this.dataDialogVisible = true
    },

    /**
     * 复制 JSON 数据到剪贴板
     */
    handleCopyJsonData() {
      if (!this.jsonDataText) return
      // 安全降级方案：navigator.clipboard 在某些环境下不可用
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(this.jsonDataText).then(() => {
            this.$message.success('已复制到剪贴板')
          }).catch(() => {
            this.copyByTextarea(this.jsonDataText)
          })
        } else {
          this.copyByTextarea(this.jsonDataText)
        }
      } catch (err) {
        this.copyByTextarea(this.jsonDataText)
      }
    },

    /**
     * 使用 textarea 降级复制
     */
    copyByTextarea(text) {
      const textarea = document.createElement('textarea')
      textarea.value = text
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        this.$message.success('已复制到剪贴板')
      } catch (err) {
        this.$message.error('复制失败')
      }
      document.body.removeChild(textarea)
    },

    /**
     * 导出 JSON 数据到文件
     */
    handleExportJsonData() {
      if (!this.jsonDataText) return
      const blob = new Blob([this.jsonDataText], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `flow-${new Date().getTime()}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      this.$message.success('文件已导出')
    },

    /**
     * 触发 JSON 文件选择
     */
    triggerImportJson() {
      if (this.$refs.jsonFileInput) {
        this.$refs.jsonFileInput.value = ''
        this.$refs.jsonFileInput.click()
      }
    },

    /**
     * 处理 JSON 文件导入（读取文件内容填入 jsonDataText）
     */
    handleJsonFileImport(event) {
      const file = event.target.files[0]
      if (!file) return
      if (!file.name.endsWith('.json') && file.type !== 'application/json') {
        this.$message.warning('请选择 JSON 格式文件')
        return
      }
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const text = e.target.result
          JSON.parse(text) // 验证是否为合法 JSON
          this.jsonDataText = text
          this.$message.success('文件已加载，可编辑后点击「应用并重绘」')
        } catch (err) {
          this.$message.error('JSON 格式错误：' + err.message)
        }
      }
      reader.readAsText(file)
    },

    /**
     * 将文本框中的 JSON 数据应用到画布（重绘图形）
     */
    applyJsonData() {
      if (!this.jsonDataText || !this.graph) return
      try {
        const data = JSON.parse(this.jsonDataText)
        this.graph.clearCells()
        this.graph.fromJSON(data)
        this.$message.success('流程图已重绘')
        // 强制缩略图刷新（fromJSON 后事件可能未触发）
        this.$nextTick(() => {
          if (this.$refs.minimapPanel && this.$refs.minimapPanel.renderMinimap) {
            this.$refs.minimapPanel.renderMinimap()
          }
        })
        this.dataDialogVisible = false
      } catch (err) {
        this.$message.error('JSON 解析失败：' + err.message)
      }
    },

    /**
     * 数据对话框关闭时重置状态
     */
    onDataDialogClose() {
      if (this.graph) {
        this.jsonDataText = JSON.stringify(this.graph.toJSON(), null, 2)
      }
    },

    /**
     * 切换框选模式
     * 框选和平移互斥：开启框选时禁用平移，关闭框选时恢复平移
     */
    toggleRubberBand() {
      if (!this.graph) return
      const selection = this.graph.getPlugin ? this.graph.getPlugin('selection') : null
      if (!selection) {
        this.$message.warning('选择插件未加载')
        return
      }
      if (this.rubberBandActive) {
        // 关闭框选 → 启用平移
        selection.disableRubberband()
        this.graph.enablePanning()
        this.rubberBandActive = false
        this.$message.info('框选已关闭，拖拽平移画布')
      } else {
        // 开启框选 → 禁用平移
        selection.enableRubberband()
        this.graph.disablePanning()
        this.rubberBandActive = true
        this.$message.info('框选已开启，拖拽框选节点（右键拖拽仍可平移）')
      }
    },

    /**
     * 撤销
     */
    handleUndo() {
      if (!this.graph) return
      if (this.graph.canUndo()) {
        this.graph.undo()
        this.updateUndoRedoState()
        this.updateCounts()
      }
    },

    /**
     * 重做
     */
    handleRedo() {
      if (!this.graph) return
      if (this.graph.canRedo()) {
        this.graph.redo()
        this.updateUndoRedoState()
        this.updateCounts()
      }
    },

    /**
     * 更新撤销/重做按钮状态
     */
    updateUndoRedoState() {
      if (!this.graph) return
      this.canUndo = this.graph.canUndo()
      this.canRedo = this.graph.canRedo()
    },

    // ===================== 工具 =====================

    /**
     * 开始拖拽调整面板宽度
     */
    startResize(panel, event) {
      event.preventDefault()
      const startX = event.clientX
      const startLeftWidth = this.nodePanelWidth
      const startRightWidth = this.propertyPanelWidth

      const onMouseMove = (e) => {
        if (panel === 'left') {
          const delta = e.clientX - startX
          this.nodePanelWidth = Math.max(120, Math.min(400, startLeftWidth + delta))
        } else {
          const delta = startX - e.clientX
          this.propertyPanelWidth = Math.max(180, Math.min(500, startRightWidth + delta))
        }
      }

      const onMouseUp = () => {
        document.removeEventListener('mousemove', onMouseMove)
        document.removeEventListener('mouseup', onMouseUp)
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }

      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'
      document.addEventListener('mousemove', onMouseMove)
      document.addEventListener('mouseup', onMouseUp)
    },

    /**
     * 更新计数
     */
    updateCounts() {
      if (!this.graph) return
      this.nodeCount = this.graph.getNodes().length
      this.edgeCount = this.graph.getEdges().length
    },

    // ===================== 查看/编辑模式切换 =====================

    /**
     * 切换查看/编辑模式
     * 查看模式：仅支持缩放、平移画布，不可编辑任何元素
     * 编辑模式：完整编辑能力
     */
    toggleViewMode() {
      if (!this.graph) return
      this.viewMode = !this.viewMode
      this.graph.isViewMode = this.viewMode

      if (this.viewMode) {
        // 进入查看模式：清除选中状态
        this.selectedNodeId = null
        this.editLabel = ''
        this.rubberBandActive = false
        // 调用 graphHelper 中的 applyViewMode 禁用 selection 插件
        if (this.graph.applyViewMode) {
          this.graph.applyViewMode()
        }
        this.$message.info('已进入查看模式，仅支持缩放、平移画布')
      } else {
        // 进入编辑模式：恢复编辑能力，重新计算画布尺寸
        if (this.graph.applyViewMode) {
          this.graph.applyViewMode()
        }
        this.$nextTick(() => {
          if (this.graph) this.graph.resize()
        })
        this.$message.info('已进入编辑模式')
      }
    }
  },

  directives: {
    'click-outside': {
      bind(el, binding, vnode) {
        el.clickOutsideEvent = function(event) {
          if (!(el === event.target || el.contains(event.target))) {
            vnode.context[binding.expression]()
          }
        }
        document.addEventListener('click', el.clickOutsideEvent)
      },
      unbind(el) {
        document.removeEventListener('click', el.clickOutsideEvent)
      }
    }
  }
}
</script>

<style scoped>
.flow-editor {
  position: relative;
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

/* 工具栏 */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 56px;
  background: #fff;
  border-bottom: 1px solid #e8e8e8;
  z-index: 10;
  flex-shrink: 0;
}

.toolbar-left {
  display: flex;
  align-items: center;
}

.editor-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.toolbar-center {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 主内容区域 */
.editor-content {
  flex: 1;
  display: flex;
  overflow: hidden;
  position: relative;
}

/* 左侧节点面板 */
.node-panel {
  background: #fff;
  border-right: 1px solid #e8e8e8;
  padding: 12px;
  overflow-y: auto;
  flex-shrink: 0;
}

.panel-title {
  font-size: 13px;
  font-weight: 600;
  color: #666;
  margin-bottom: 12px;
}

.node-template {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  margin-bottom: 8px;
  background: #fafafa;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  cursor: move;
  transition: all 0.2s;
  user-select: none;
}

.node-template:hover {
  background: #EFF4FF;
  border-color: #5F95FF;
}

.node-icon {
  font-size: 18px;
  margin-right: 8px;
}

.node-label {
  font-size: 13px;
  color: #333;
}

/* 画布容器 + overlay wrapper */
.canvas-wrapper {
  flex: 1;
  position: relative;
  overflow: hidden;
}

/* 画布本体 */
.graph-container {
  width: 100%;
  height: 100%;
}

/* X6 SVG 层始终在 overlay 下方 */
.canvas-wrapper svg {
  z-index: 0 !important;
}

/* 缩放控件 - 画布左下角 */
.zoom-controls-floating {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 100;
}

/* 缩略图 - 画布右下角 */
.minimap-panel {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 100;
}

/* 右侧属性面板 */
.property-panel {
  background: #fff;
  border-left: 1px solid #e8e8e8;
  padding: 12px;
  overflow-y: auto;
  flex-shrink: 0;
}

.node-properties {
  font-size: 13px;
}

.property-item {
  margin-bottom: 12px;
}

.property-item label {
  display: block;
  color: #999;
  margin-bottom: 4px;
  font-size: 12px;
}

.property-item span {
  color: #333;
  font-size: 13px;
}

.empty-tip {
  text-align: center;
  color: #999;
  font-size: 13px;
  padding: 40px 0;
}

/* 状态栏 */
.status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 28px;
  background: #fafafa;
  border-top: 1px solid #e8e8e8;
  font-size: 12px;
  color: #999;
  flex-shrink: 0;
}

.status-left {
  display: flex;
  gap: 16px;
}

.status-right {
  color: #bbb;
  font-size: 11px;
}

/* 全局节点下拉菜单（fixed 定位，脱离 SVG 层叠上下文） */
.global-node-menu {
  position: fixed;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  padding: 4px 0;
  min-width: 120px;
  z-index: 9999;
}

.global-node-menu .dropdown-item {
  display: flex;
  align-items: center;
  padding: 8px 14px;
  cursor: pointer;
  font-size: 13px;
  color: #333;
  transition: background 0.2s;
  white-space: nowrap;
}

.global-node-menu .dropdown-item:hover {
  background: #F5F5F5;
}

.global-node-menu .dropdown-item i {
  margin-right: 8px;
  font-size: 14px;
  width: 16px;
  text-align: center;
}
/* ==================== 自定义数据区域 ==================== */
.property-section {
  margin-top: 12px;
  border-top: 1px solid #EBEEF5;
  padding-top: 12px;
}

.section-title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
  padding: 0 4px;
}

.custom-data-toolbar {
  padding: 0 4px;
  margin-bottom: 8px;
}

.custom-field-card {
  background: #FAFAFA;
  border: 1px solid #EBEEF5;
  border-radius: 4px;
  padding: 10px;
  margin-bottom: 8px;
}

.field-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.field-index {
  font-size: 12px;
  color: #909399;
}

.field-form-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-form-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.field-form-item > label {
  font-size: 12px;
  color: #606266;
  min-width: 50px;
  text-align: right;
  flex-shrink: 0;
}

.field-form-item .el-input,
.field-form-item .el-select,
.field-form-item .el-date-editor {
  flex: 1;
  min-width: 0;
}

.field-form-item .el-radio-group,
.field-form-item .el-checkbox-group {
  flex: 1;
  line-height: 28px;
}

.field-value-item {
  /* 值输入区域 */
}

.field-options-section {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #DCDFE6;
}

.options-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  font-size: 12px;
  color: #909399;
}

.option-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
}

.option-row .el-input {
  flex: 1;
}

/* 字段拖拽手柄 */
.field-drag-handle {
  cursor: grab;
  display: inline-flex;
  align-items: center;
  font-size: 14px;
  color: #bbb;
  user-select: none;
  flex-shrink: 0;
}
.field-drag-handle:active {
  cursor: grabbing;
  color: #409EFF;
}

/* 选项拖拽手柄 */
.option-drag-handle {
  cursor: grab;
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  color: #bbb;
  user-select: none;
  flex-shrink: 0;
  margin-right: 2px;
}
.option-drag-handle:active {
  cursor: grabbing;
  color: #409EFF;
}

/* 拖拽中的字段卡片样式 */
.custom-field-card.sortable-ghost {
  opacity: 0.4;
  background: #E6F7FF;
}

/* 选项拖拽中的样式 */
.option-row.sortable-ghost {
  opacity: 0.4;
  background: #f0f0f0;
}
</style>
