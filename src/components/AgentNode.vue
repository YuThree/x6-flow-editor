<template>
  <div class="vue-node" :class="{ selected: localSelected }" :style="nodeStyle">
    <!-- 节点图标 -->
    <div class="node-icon-wrapper" :style="iconWrapperStyle">
      <span class="node-icon">{{ localIcon }}</span>
    </div>

    <!-- 节点内容 -->
    <div class="node-content">
      <div class="node-label" :style="{ color: localColor }">{{ localLabel }}</div>
      <div class="node-type-label">{{ typeLabel }}</div>
    </div>

    <!-- 状态指示灯 -->
    <div class="node-status" :style="{ background: localColor }"></div>

    <!-- 右上角下拉菜单触发器 -->
    <div class="node-menu-trigger" @click.stop="openMenu">
      <i class="el-icon-more"></i>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AgentNode',

  inject: ['getNode', 'getGraph'],

  data() {
    return {
      // 本地数据副本（响应式，用于模板渲染）
      // 注意：Vue 2 中 _ 和 $ 开头的属性不会被代理，所以不用下划线
      localLabel: '节点',
      localIcon: '⚙',
      localNodeType: 'process',
      localColor: '#1890FF',
      localBgColor: '#E6F7FF',
      localBorderColor: '#1890FF',
      localMenus: [],
      localNodeId: '',
      // 是否选中
      localSelected: false
    }
  },

  computed: {
    typeLabel() {
      const labels = {
        start: '开始',
        process: '处理',
        decision: '判断',
        end: '结束'
      }
      return labels[this.localNodeType] || '处理'
    },

    nodeStyle() {
      return {
        background: this.localBgColor,
        borderColor: this.localBorderColor
      }
    },

    iconWrapperStyle() {
      return {
        color: this.localColor
      }
    }
  },

  mounted() {
    // 获取原始 X6 实例引用（不放入 data，避免 Vue 响应式代理破坏）
    this.rawNode = this.getNode()
    this.rawGraph = this.getGraph()

    // 初始化数据
    this.updateFromNodeData()

    // 监听节点数据变化 — X6 3.x setData() 触发 'change:data' 事件
    this.rawNode.on('change:data', this.onDataChanged)
  },

  beforeDestroy() {
    if (this.rawNode) {
      this.rawNode.off('change:data', this.onDataChanged)
    }
  },

  methods: {
    /**
     * 数据变化回调（绑定到 this，方便移除）
     */
    onDataChanged() {
      this.updateFromNodeData()
    },

    /**
     * 从节点数据更新本地状态
     * X6 3.x + vue-shape：回调在 X6 内部触发，Vue 可能无法自动感知变化，
     * 需要 $forceUpdate() 强制刷新组件
     */
    updateFromNodeData() {
      const data = this.rawNode.getData() || {}
      this.localLabel = data.label || '节点'
      this.localIcon = data.icon || '⚙'
      this.localNodeType = data.nodeType || 'process'
      this.localColor = data.color || '#1890FF'
      this.localBgColor = data.bgColor || '#E6F7FF'
      this.localBorderColor = data.borderColor || '#1890FF'
      this.localMenus = data.dropdownMenus || []
      this.localNodeId = data.nodeId || this.rawNode.id
      this.localSelected = !!data.selected
      // 强制 Vue 重新渲染，确保模板中的 {{ localLabel }} 等绑定更新
      this.$forceUpdate()
    },

    /**
     * 打开下拉菜单（触发给父组件，在 body 层级渲染以脱离 SVG 层叠上下文）
     */
    openMenu() {
      if (!this.rawGraph) return
      const rect = this.$el.getBoundingClientRect()
      const isViewMode = this.rawGraph.isViewMode
      let menus = this.localMenus
      if (isViewMode) {
        // 查看模式下只显示 showInViewMode 为 true 的菜单项（即"查看数据"）
        menus = menus.filter(item => item.showInViewMode)
      }
      this.rawGraph.trigger('node:menu:open', {
        x: rect.right + 4,
        y: rect.top + 4,
        menus: menus,
        nodeData: {
          id: this.localNodeId,
          label: this.localLabel,
          nodeType: this.localNodeType
        }
      })
    }
  }
}
</script>

<style scoped>
.vue-node {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-radius: 8px;
  border: 2px solid;
  height: 100%;
  box-sizing: border-box;
  position: relative;
  cursor: move;
  user-select: none;
  transition: all 0.2s;
  /* X6 连接桩在 SVG 层，Vue DOM 不能拦截鼠标事件，否则无法拖拽连线 */
  pointer-events: none;
}

.vue-node:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.vue-node.selected {
  outline: 2px dashed #1890FF;
  outline-offset: 3px;
  box-shadow: 0 0 0 4px rgba(24, 144, 255, 0.12), 0 4px 16px rgba(24, 144, 255, 0.15);
}

.node-icon-wrapper {
  font-size: 24px;
  margin-right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.8);
}

.node-icon {
  font-style: normal;
}

.node-content {
  flex: 1;
  min-width: 0;
}

.node-label {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-type-label {
  font-size: 11px;
  color: #999;
}

.node-status {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-left: 8px;
  flex-shrink: 0;
}

.node-menu-trigger {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  cursor: pointer;
  color: #999;
  font-size: 12px;
  opacity: 1;
  z-index: 10;
  /* 恢复鼠标事件，使菜单按钮可点击 */
  pointer-events: auto;
}

.node-menu-trigger:hover {
  background: rgba(0, 0, 0, 0.06);
  color: #333;
}
</style>
