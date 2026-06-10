<template>
  <div class="zoom-controls">
    <!-- 放大 -->
    <el-tooltip content="放大" placement="top">
      <el-button
        size="mini"
        icon="el-icon-plus"
        :disabled="currentZoom >= maxZoom"
        @click="handleZoomIn"
      />
    </el-tooltip>

    <!-- 缩放比例显示/输入 -->
    <el-input
      v-model="zoomDisplay"
      size="mini"
      class="zoom-input"
      @keyup.enter.native="handleZoomInput"
      @blur="handleZoomInput"
    >
      <template slot="append">%</template>
    </el-input>

    <!-- 缩小 -->
    <el-tooltip content="缩小" placement="top">
      <el-button
        size="mini"
        icon="el-icon-minus"
        :disabled="currentZoom <= minZoom"
        @click="handleZoomOut"
      />
    </el-tooltip>

    <!-- 分隔线 -->
    <div class="zoom-divider"></div>

    <!-- 适应画布 -->
    <el-tooltip content="适应画布" placement="top">
      <el-button
        size="mini"
        icon="el-icon-full-screen"
        @click="handleFitToContent"
      />
    </el-tooltip>

    <!-- 实际大小 -->
    <el-tooltip content="实际大小" placement="top">
      <el-button
        size="mini"
        icon="el-icon-crop"
        @click="handleActualSize"
      />
    </el-tooltip>
  </div>
</template>

<script>
export default {
  name: 'ZoomControls',

  props: {
    // X6 Graph 实例
    graph: {
      required: true,
      validator(val) {
        return val && typeof val.zoom === 'function'
      }
    },
    // 最小缩放比例
    minZoom: {
      type: Number,
      default: 10
    },
    // 最大缩放比例
    maxZoom: {
      type: Number,
      default: 300
    }
  },

  data() {
    return {
      currentZoom: 100,
      zoomDisplay: '100'
    }
  },

  mounted() {
    this.updateZoomDisplay()
    if (this.graph) {
      // X6 3.x: scale 事件参数为 { sx, sy }
      this.graph.on('scale', ({ sx }) => {
        this.currentZoom = Math.round(sx * 100)
        this.zoomDisplay = String(this.currentZoom)
      })
    }
  },

  methods: {
    /**
     * 更新缩放显示
     * X6 3.x: graph.scale() 返回 { sx, sy } 或接受参数设置缩放
     */
    updateZoomDisplay() {
      if (this.graph) {
        const scale = this.graph.scale()
        const zoom = typeof scale === 'number' ? scale : (scale.sx || 1)
        this.currentZoom = Math.round(zoom * 100)
        this.zoomDisplay = String(this.currentZoom)
      }
    },

    /**
     * 放大
     */
    handleZoomIn() {
      if (!this.graph) return
      const newZoom = Math.min(this.currentZoom + 10, this.maxZoom)
      this.graph.zoomTo(newZoom / 100)
      this.updateZoomDisplay()
    },

    /**
     * 缩小
     */
    handleZoomOut() {
      if (!this.graph) return
      const newZoom = Math.max(this.currentZoom - 10, this.minZoom)
      this.graph.zoomTo(newZoom / 100)
      this.updateZoomDisplay()
    },

    /**
     * 处理缩放输入
     */
    handleZoomInput() {
      if (!this.graph) return

      let value = parseInt(this.zoomDisplay, 10)

      if (isNaN(value)) {
        value = this.currentZoom
      } else {
        value = Math.max(this.minZoom, Math.min(this.maxZoom, value))
      }

      this.graph.zoomTo(value / 100)
      this.updateZoomDisplay()
    },

    /**
     * 适应画布
     */
    handleFitToContent() {
      if (!this.graph) return
      this.graph.scaleContentToFit({
        padding: 30,
        maxScale: 1.5
      })
      this.updateZoomDisplay()
    },

    /**
     * 实际大小
     */
    handleActualSize() {
      if (!this.graph) return
      this.graph.zoomTo(1)
      this.updateZoomDisplay()
    }
  }
}
</script>

<style scoped>
.zoom-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

.zoom-input {
  width: 60px;
}

.zoom-input >>> .el-input__inner {
  text-align: center;
  padding: 0 4px;
  height: 28px;
}

.zoom-input >>> .el-input-group__append {
  padding: 0 4px;
  background: #f5f7fa;
  color: #909399;
  font-size: 12px;
}

.zoom-divider {
  width: 1px;
  height: 20px;
  background: #e8e8e8;
  margin: 0 4px;
}
</style>
