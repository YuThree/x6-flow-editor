<template>
  <div class="custom-node" :class="`node-type-${nodeType}`">
    <!-- 节点图标 -->
    <div class="node-icon">
      {{ icon }}
    </div>

    <!-- 节点标签 -->
    <div class="node-label">
      {{ label }}
    </div>

    <!-- 右上角下拉按钮 -->
    <el-dropdown
      class="node-dropdown"
      trigger="click"
      @command="handleMenuClick"
    >
      <span class="dropdown-trigger">⋯</span>
      <el-dropdown-menu slot="dropdown">
        <el-dropdown-item
          v-for="(menu, index) in safeDropdownMenus"
          :key="index"
          :command="menu.action"
        >
          {{ menu.label }}
        </el-dropdown-item>
      </el-dropdown-menu>
    </el-dropdown>
  </div>
</template>

<script>
export default {
  name: 'NodeItem',

  inject: ['getGraph', 'getNode'],

  props: {
    // 节点标签
    label: {
      type: String,
      default: '节点'
    },
    // 节点类型
    nodeType: {
      type: String,
      default: 'process'
    },
    // 节点图标
    icon: {
      type: String,
      default: '⚙'
    },
    // 下拉菜单配置
    dropdownMenus: {
      type: Array,
      default: () => []
    },
    // 节点 ID（由 X6 注入）
    nodeId: {
      type: String,
      default: ''
    }
  },

  computed: {
    safeDropdownMenus() {
      return Array.isArray(this.dropdownMenus) ? this.dropdownMenus : []
    }
  },

  methods: {
    /**
     * 处理下拉菜单点击
     */
    handleMenuClick(action) {
      const graph = this.getGraph && this.getGraph()
      const node = this.getNode && this.getNode()

      if (!graph || !node) {
        console.warn('[NodeItem] 无法获取 graph 或 node 实例')
        return
      }

      // 获取节点关系
      const parentNodes = []
      const childNodes = []
      const edges = []

      graph.getEdges().forEach(edge => {
        const sourceId = edge.getSourceCellId()
        const targetId = edge.getTargetCellId()

        if (targetId === node.id) {
          const sourceNode = graph.getCellById(sourceId)
          if (sourceNode && sourceNode.isNode()) {
            parentNodes.push({
              id: sourceNode.id,
              label: sourceNode.data?.label || '',
              type: sourceNode.data?.nodeType || ''
            })
          }
          edges.push({
            id: edge.id,
            type: 'incoming',
            source: sourceId,
            target: targetId,
            label: edge.getLabels()[0]?.attrs?.text?.text || ''
          })
        }

        if (sourceId === node.id) {
          const targetNode = graph.getCellById(targetId)
          if (targetNode && targetNode.isNode()) {
            childNodes.push({
              id: targetNode.id,
              label: targetNode.data?.label || '',
              type: targetNode.data?.nodeType || ''
            })
          }
          edges.push({
            id: edge.id,
            type: 'outgoing',
            source: sourceId,
            target: targetId,
            label: edge.getLabels()[0]?.attrs?.text?.text || ''
          })
        }
      })

      // 构造节点数据
      const nodeData = {
        id: node.id,
        label: node.data?.label || '',
        nodeType: node.data?.nodeType || '',
        position: node.getPosition(),
        size: node.getSize(),
        data: node.data
      }

      // 输出到控制台
      console.group('📌 节点菜单点击')
      console.log('Action:', action)
      console.log('当前节点:', nodeData)
      console.log('上级节点:', parentNodes)
      console.log('下级节点:', childNodes)
      console.log('连线信息:', edges)
      console.groupEnd()

      // 触发事件到 FlowEditor
      graph.trigger('node:menu:click', {
        action,
        nodeData,
        parentNodes,
        childNodes,
        edges
      })
    }
  }
}
</script>

<style scoped>
.custom-node {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: #F4F4FF;
  border: 1px solid #5F95FF;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
  box-sizing: border-box;
}

.custom-node:hover {
  box-shadow: 0 2px 8px rgba(95, 149, 255, 0.3);
}

/* 不同节点类型的样式 */
.node-type-start {
  background: #F6FFED;
  border-color: #52C41A;
}

.node-type-start:hover {
  box-shadow: 0 2px 8px rgba(82, 196, 26, 0.3);
}

.node-type-decision {
  background: #FFF7E6;
  border-color: #FA8C16;
}

.node-type-decision:hover {
  box-shadow: 0 2px 8px rgba(250, 140, 22, 0.3);
}

.node-type-end {
  background: #FFF1F0;
  border-color: #FF4D4F;
}

.node-type-end:hover {
  box-shadow: 0 2px 8px rgba(255, 77, 79, 0.3);
}

.node-icon {
  font-size: 24px;
  margin-right: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 4px;
  flex-shrink: 0;
}

.node-label {
  flex: 1;
  font-size: 14px;
  font-weight: 500;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-dropdown {
  position: absolute;
  top: 4px;
  right: 4px;
}

.dropdown-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.06);
  color: #666;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s;
  user-select: none;
}

.dropdown-trigger:hover {
  background: rgba(0, 0, 0, 0.12);
  color: #333;
}
</style>
