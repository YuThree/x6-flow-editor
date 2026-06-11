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
      _onTranslate: null,
      _onScale: null,
      _onCellAdded: null,
      _onCellRemoved: null,
      _onPositionChange: null
    }
  },

  mounted() {
    this.bindEvents()
    this.renderMinimap()
  },

  beforeDestroy() {
    this.unbindEvents()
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

        // 绘制节点文字
        const label = data.label || ''
        if (label) {
          ctx.fillStyle = '#333'
          const adaptiveSize = Math.max(8, Math.min(11, w * 0.22))
          ctx.font = `bold ${adaptiveSize}px Arial, sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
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

      // 绘制可视框
      this.drawViewportIndicator(ctx, minX, minY, scale, offsetX, offsetY)
    },

    /**
     * 绘制可视框（红色半透明矩形）
     */
    drawViewportIndicator(ctx, minX, minY, scale, offsetX, offsetY) {
      try {
        const container = this.graph.container
        if (!container) return

        const cw = container.clientWidth || this.graph.options.width || 800
        const ch = container.clientHeight || this.graph.options.height || 600

        const { tx, ty } = this.graph.translate()
        const { sx, sy } = this.graph.scale()

        // 视口在画布坐标系中的位置
        const vx = -tx / sx
        const vy = -ty / sy
        const vw = cw / sx
        const vh = ch / sy

        // 映射到缩略图坐标
        const mx = (vx - minX) * scale + offsetX
        const my = (vy - minY) * scale + offsetY
        const mw = vw * scale
        const mh = vh * scale

        // 限制在缩略图范围内
        const x = Math.max(0, Math.min(mx, this.width))
        const y = Math.max(0, Math.min(my, this.height))
        const w = Math.max(2, Math.min(mw, this.width - x))
        const h = Math.max(2, Math.min(mh, this.height - y))

        // 半透明红色填充
        ctx.fillStyle = 'rgba(255, 77, 79, 0.08)'
        ctx.fillRect(x, y, w, h)

        // 红色边框
        ctx.strokeStyle = '#FF4D4F'
        ctx.lineWidth = 1.5
        ctx.strokeRect(x, y, w, h)
      } catch (e) {
        // 忽略绘制错误
      }
    },

    /**
     * 绑定画布事件，事件驱动刷新（替代定时器）
     */
    bindEvents() {
      if (!this.graph) return

      this._onTranslate = () => this.renderMinimap()
      this._onScale = () => this.renderMinimap()
      this._onCellAdded = () => this.renderMinimap()
      this._onCellRemoved = () => this.renderMinimap()
      this._onPositionChange = () => this.renderMinimap()

      this.graph.on('translate', this._onTranslate)
      this.graph.on('scale', this._onScale)
      this.graph.on('cell:added', this._onCellAdded)
      this.graph.on('cell:removed', this._onCellRemoved)
      this.graph.on('cell:change:position', this._onPositionChange)
    },

    /**
     * 解绑画布事件
     */
    unbindEvents() {
      if (!this.graph) return
      if (this._onTranslate) {
        this.graph.off('translate', this._onTranslate)
        this._onTranslate = null
      }
      if (this._onScale) {
        this.graph.off('scale', this._onScale)
        this._onScale = null
      }
      if (this._onCellAdded) {
        this.graph.off('cell:added', this._onCellAdded)
        this._onCellAdded = null
      }
      if (this._onCellRemoved) {
        this.graph.off('cell:removed', this._onCellRemoved)
        this._onCellRemoved = null
      }
      if (this._onPositionChange) {
        this.graph.off('cell:change:position', this._onPositionChange)
        this._onPositionChange = null
      }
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
