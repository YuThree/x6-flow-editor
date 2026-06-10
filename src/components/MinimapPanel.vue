<template>
  <div class="minimap-panel" :class="{ collapsed: isCollapsed }">
    <!-- 折叠/展开按钮 -->
    <div class="minimap-header">
      <span class="minimap-title">缩略图</span>
      <el-button
        class="collapse-btn"
        type="text"
        :icon="isCollapsed ? 'el-icon-d-arrow-left' : 'el-icon-d-arrow-right'"
        @click="toggleCollapse"
      />
    </div>

    <!-- 缩略图容器 -->
    <div v-show="!isCollapsed" class="minimap-container">
      <canvas ref="minimapCanvas" :width="width" :height="height" />
    </div>
  </div>
</template>

<script>
export default {
  name: 'MinimapPanel',

  props: {
    // X6 Graph 实例
    graph: {
      required: true,
      validator(val) {
        return val && typeof val.getCells === 'function'
      }
    },
    // 缩略图宽度
    width: {
      type: Number,
      default: 200
    },
    // 缩略图高度
    height: {
      type: Number,
      default: 150
    }
  },

  data() {
    return {
      isCollapsed: false,
      timer: null
    }
  },

  mounted() {
    this.renderMinimap()
  },

  beforeDestroy() {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  },

  methods: {
    /**
     * 渲染缩略图
     */
    renderMinimap() {
      if (!this.graph || !this.$refs.minimapCanvas) return

      const canvas = this.$refs.minimapCanvas
      const ctx = canvas.getContext('2d')

      // 清空画布
      ctx.clearRect(0, 0, this.width, this.height)

      // 绘制背景
      ctx.fillStyle = '#fafafa'
      ctx.fillRect(0, 0, this.width, this.height)

      const cells = this.graph.getCells()
      const nodes = cells.filter(cell => cell.isNode && cell.isNode())

      if (nodes.length === 0) {
        ctx.fillStyle = '#ccc'
        ctx.font = '12px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('暂无内容', this.width / 2, this.height / 2)
        this.scheduleRender()
        return
      }

      // 计算边界
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      nodes.forEach(node => {
        const pos = node.getPosition()
        const size = node.getSize()
        minX = Math.min(minX, pos.x)
        minY = Math.min(minY, pos.y)
        maxX = Math.max(maxX, pos.x + size.width)
        maxY = Math.max(maxY, pos.y + size.height)
      })

      const padding = 60
      minX -= padding
      minY -= padding
      maxX += padding
      maxY += padding

      const graphW = maxX - minX
      const graphH = maxY - minY
      const scale = Math.min(this.width / graphW, this.height / graphH) * 0.85
      const offsetX = (this.width - graphW * scale) / 2
      const offsetY = (this.height - graphH * scale) / 2

      // 绘制节点
      nodes.forEach(node => {
        const pos = node.getPosition()
        const size = node.getSize()
        const data = (node.getData && typeof node.getData === 'function') ? (node.getData() || {}) : (node.data || {})
        const nodeType = data.nodeType || 'process'

        const x = (pos.x - minX) * scale + offsetX
        const y = (pos.y - minY) * scale + offsetY
        const w = size.width * scale
        const h = size.height * scale

        // 根据节点类型设置颜色
        const colors = {
          start: { fill: '#F6FFED', stroke: '#52C41A' },
          decision: { fill: '#FFF7E6', stroke: '#FA8C16' },
          end: { fill: '#FFF1F0', stroke: '#FF4D4F' },
          process: { fill: '#F4F4FF', stroke: '#5F95FF' }
        }
        const color = colors[nodeType] || colors.process

        ctx.fillStyle = color.fill
        ctx.fillRect(x, y, w, h)

        ctx.strokeStyle = color.stroke
        ctx.lineWidth = 1
        ctx.strokeRect(x, y, w, h)

        // 绘制节点文字（名称显示在节点内部居中）
        const label = data.label || ''
        if (label) {
          ctx.fillStyle = '#333'
          // 根据缩略图中节点宽度自适应字体大小，最小 8px，最大 11px
          const adaptiveSize = Math.max(8, Math.min(11, w * 0.22))
          ctx.font = `bold ${adaptiveSize}px Arial, sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          // 文字截断，防止超出节点宽度
          const maxChars = Math.floor(w / (adaptiveSize * 0.6))
          const displayLabel = label.length > maxChars ? label.slice(0, maxChars - 1) + '…' : label
          ctx.fillText(displayLabel, x + w / 2, y + h / 2)
        }
      })

      // 绘制连线
      const edges = cells.filter(cell => cell.isEdge && cell.isEdge())
      edges.forEach(edge => {
        const sourceNode = this.graph.getCellById(edge.getSourceCellId())
        const targetNode = this.graph.getCellById(edge.getTargetCellId())

        if (sourceNode && targetNode) {
          const sp = sourceNode.getPosition()
          const ss = sourceNode.getSize()
          const tp = targetNode.getPosition()
          const ts = targetNode.getSize()

          const x1 = (sp.x + ss.width / 2 - minX) * scale + offsetX
          const y1 = (sp.y + ss.height / 2 - minY) * scale + offsetY
          const x2 = (tp.x + ts.width / 2 - minX) * scale + offsetX
          const y2 = (tp.y + ts.height / 2 - minY) * scale + offsetY

          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.strokeStyle = '#A2B1C3'
          ctx.lineWidth = 1
          ctx.stroke()
        }
      })

      this.scheduleRender()
    },

    /**
     * 定时刷新（简化版）
     */
    scheduleRender() {
      if (this.timer) clearTimeout(this.timer)
      this.timer = setTimeout(() => {
        this.renderMinimap()
      }, 1500)
    },

    /**
     * 切换折叠/展开
     */
    toggleCollapse() {
      this.isCollapsed = !this.isCollapsed
    }
  }
}
</script>

<style scoped>
.minimap-panel {
  position: absolute;
  right: 12px;
  bottom: 12px;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  transition: all 0.3s;
  z-index: 100;
}

.minimap-panel.collapsed {
  width: auto;
  height: auto;
}

.minimap-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: #fafafa;
  border-bottom: 1px solid #e8e8e8;
}

.minimap-title {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.collapse-btn {
  padding: 0;
  font-size: 12px;
}

.minimap-container {
  width: 200px;
  height: 150px;
  overflow: hidden;
}
</style>
