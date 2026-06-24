/**
 * X6 3.x 图编辑引擎工具函数
 * 基于 @antv/x6@3.1.7 + @antv/x6-vue-shape
 *
 * 支持两种节点渲染方式：
 * 1. vue-shape：使用 Vue 组件渲染（需要 import '@antv/x6-vue-shape'）
 * 2. agent-node：使用 SVG markup 渲染（备用方案）
 */

import { Graph, Node, Edge } from '@antv/x6'
import { Selection } from '@antv/x6/es/plugin/selection'
import { Snapline } from '@antv/x6/es/plugin/snapline'
import { Keyboard } from '@antv/x6/es/plugin/keyboard'
import { Clipboard } from '@antv/x6/es/plugin/clipboard'
import { History } from '@antv/x6/es/plugin/history'
import { Minimap } from '@antv/x6/es/plugin/minimap'
import { Scroller } from '@antv/x6/es/plugin/scroller'

// 导入 Vue 节点组件（用于 vue-shape）
import VueAgentNode from '../components/AgentNode.vue'
import { register as registerVueShape } from '@antv/x6-vue-shape'

// 注册 Vue 自定义节点 shape（x6-vue-shape 方式）
registerVueShape({
  shape: 'agent-vue-node',
  component: VueAgentNode,
  width: 240,
  height: 80
})

// ===================== 注册自定义连线形状（X6 3.x） =====================
Graph.registerEdge('agent-edge', {
  markup: [
    { tagName: 'path', selector: 'wrap', attrs: { fill: 'none', stroke: 'transparent', strokeWidth: 10 } },
    { tagName: 'path', selector: 'line', attrs: { fill: 'none', stroke: '#5F95FF', strokeWidth: 2 } }
  ],
  attrs: {
    line: {
      connection: true,
      stroke: '#5F95FF',
      strokeWidth: 2,
      targetMarker: {
        name: 'block',
        width: 12,
        height: 8
      }
    },
    wrap: {
      connection: true,
      stroke: 'transparent',
      strokeWidth: 10
    }
  }
}, true)

// ===================== 节点类型配置 =====================

export const NODE_TYPES = {
  start: {
    label: '开始',
    icon: '▶',
    color: '#52C41A',
    bgColor: '#F6FFED',
    borderColor: '#52C41A'
  },
  process: {
    label: '处理',
    icon: '⚙',
    color: '#1890FF',
    bgColor: '#E6F7FF',
    borderColor: '#1890FF'
  },
  decision: {
    label: '判断',
    icon: '◆',
    color: '#FA8C16',
    bgColor: '#FFF7E6',
    borderColor: '#FA8C16'
  },
  end: {
    label: '结束',
    icon: '⏹',
    color: '#FF4D4F',
    bgColor: '#FFF1F0',
    borderColor: '#FF4D4F'
  }
}

// ===================== 创建 Graph =====================

/**
 * 创建 X6 Graph 实例（X6 3.x API）
 * @param {HTMLElement} container - 画布容器
 * @returns {Graph} X6 Graph 实例
 */
export function createGraph(container) {
  const graph = new Graph({
    container,
    width: container.clientWidth,
    height: container.clientHeight,
    autoResize: true,
    background: {
      color: '#F8F9FA'
    },
    grid: {
      size: 10,
      visible: true,
      type: 'mesh',
      args: {
        color: '#E8E8E8',
        thickness: 1
      }
    },
    mousewheel: {
      enabled: true,
      // 去掉 modifiers：直接滚轮即可缩放（画布 overflow:hidden，无滚动冲突）
      minScale: 0.1,
      maxScale: 3,
      factor: 1.1,       // 每次滚轮缩放 10%
      zoomAtMousePosition: true  // 以鼠标位置为中心缩放
    },
    panning: {
      enabled: true,
      eventTypes: ['leftMouseDown', 'rightMouseDown']  // 左键/右键拖拽 = 平移画布
    },
    scaling: {
      min: 0.2,
      max: 2
    },
    connecting: {
      enabled: true,       // 查看模式下会通过 viewMode 变化动态关闭
      // manhattan 智能路由：自动绕开所有节点的正交折线
      router: {
        name: 'manhattan',
        args: {
          step: 16,              // 网格步长，越小路径越精细
          padding: 10,           // 节点边界扩展，避免贴太近
          maxDirectionChange: 90, // 最大转向角度
          excludeTerminals: [],  // 不排除源/目标节点（从边缘出发）
          startDirections: ['right', 'left', 'top', 'bottom'],
          endDirections: ['right', 'left', 'top', 'bottom']
        }
      },
      connector: 'rounded', // 圆角折线，比直角好看
      anchor: 'center',
      // boundary：连线终点在节点边界外，padding 给箭头留足空间避免被截断
      connectionPoint: { name: 'boundary', args: { padding: 16 } },
      allowBlank: false,
      snap: {
        radius: 20
      },
      // 只允许在设置了 magnet 的元素上创建连线
      validateMagnet({ magnet }) {
        return magnet.getAttribute('magnet') === 'true'
      },
      createEdge() {
        return graph.createEdge({
          shape: 'agent-edge',
          router: {
            name: 'manhattan',
            args: { step: 16, padding: 10, maxDirectionChange: 90 }
          },
          connector: 'rounded',
          attrs: {
            line: {
              stroke: '#5F95FF',
              strokeWidth: 2,
              targetMarker: {
                name: 'classic',
                width: 10,
                height: 6
              }
            }
          },
          zIndex: 0
        })
      }
    },
    selecting: {
      enabled: true,
      multiple: true,
      rubberband: false,   // 默认关闭框选，由工具栏按钮控制
      movable: true,       // 框选时是否可同时移动选中元素
      showNodeSelectionBox: false,
      showEdgeSelectionBox: false
    }
  })

  // 注册插件（X6 3.x 使用 graph.use()）
  graph.use(new Selection({
    multiple: true,
    rubberband: false,   // 默认关闭框选
    movable: true,
    showNodeSelectionBox: false,
    showEdgeSelectionBox: false
  }))

  graph.use(new Snapline({ enabled: true }))
  graph.use(new Keyboard({ enabled: true }))
  graph.use(new Clipboard())
  graph.use(new History({
    enabled: true,
    beforeAddCommand(event, args) {
      // 忽略端口(ports)变化 — 鼠标悬停时显示/隐藏连接桩
      if (args && args.cell && args.cell.isNode && args.cell.isNode() && args.key === 'ports') {
        return false
      }
      // 忽略连线 vertices 变化 — 节点拖拽时连线重新路由
      if (args && args.cell && args.cell.isEdge && args.cell.isEdge() && args.key === 'vertices') {
        return false
      }
      // 忽略连线 tools 变化 — 鼠标悬停时动态添加/移除删除按钮
      if (args && args.cell && args.cell.isEdge && args.cell.isEdge() && args.key === 'tools') {
        return false
      }
      return true
    }
  }))
  // 禁用 Scroller 插件（会导致白板和滚动条）
  // graph.use(new Scroller({
  //   enabled: true,
  //   pageVisible: false,
  //   pageBreak: false
  // }))

  // 查看模式状态控制：在查看模式下禁用节点选中、拖动、连线创建
  const applyViewMode = () => {
    const isView = graph.isViewMode
    console.log('[graphHelper] applyViewMode called, isView=' + isView)
    if (isView) {
      // 禁用 selection 插件：不能选中、不能框选、不能拖拽选中元素
      graph.disableSelection()
      // 动态设置 interacting.nodeMovable 为函数，实时检查 isViewMode
      // 这样 X6 的 startNodeDragging 会在每次拖动时检查 can('nodeMovable')
      graph.options.interacting = graph.options.interacting || {}
      graph.options.interacting.nodeMovable = () => !graph.isViewMode
      console.log('[graphHelper] set nodeMovable = function')
      // 进入查看模式：为所有节点快照当前位置
      graph.getNodes().forEach(node => {
        const pos = node.getPosition()
        if (pos) {
          node._savedX = pos.x
          node._savedY = pos.y
        }
      })
    } else {
      // 启用 selection 插件
      graph.enableSelection()
      // 恢复为 true（允许所有节点拖动）
      if (graph.options.interacting) {
        graph.options.interacting.nodeMovable = true
      }
      console.log('[graphHelper] set nodeMovable = true')
      // 退出查看模式：清除 _savedX 标记
      graph.getNodes().forEach(node => {
        delete node._savedX
        delete node._savedY
      })
    }
    // 触发画布自适应重绘
    graph.resize()
  }

  // 将 applyViewMode 挂载到 graph 实例上，供外部调用
  // 初始状态：编辑模式，清除 _savedX 标记
  graph.getNodes().forEach(node => {
    delete node._savedX
    delete node._savedY
  })
  graph.applyViewMode = applyViewMode

  // 初始应用查看模式状态
  applyViewMode()

  // 查看模式下阻止节点被拖动：在拖动过程中实时还原位置
  // X6 3.x 中节点拖动触发 cell:change:position 事件，用 history.ignore 包裹还原操作避免进入撤销栈
  graph.on('cell:change:position', ({ cell }) => {
    if (graph.isViewMode && cell.isNode() && cell._savedX != null) {
      const pos = cell.getPosition()
      if (pos && (pos.x !== cell._savedX || pos.y !== cell._savedY)) {
        if (graph.history && typeof graph.history.ignore === 'function') {
          graph.history.ignore(() => {
            cell.setPosition(cell._savedX, cell._savedY)
          })
        }
      }
    }
  })

  // 在节点开始拖动时快照位置
  graph.on('cell:mousedown', ({ cell }) => {
    if (graph.isViewMode && cell.isNode()) {
      const pos = cell.getPosition()
      if (pos) {
        cell._savedX = pos.x
        cell._savedY = pos.y
      }
    }
  })

  // 连接桩显示/隐藏（全局事件，比 node.on 更可靠）
  // X6 3.x 中通过 setPortProp 修改端口属性来控制显示/隐藏
  const getSelectionPlugin = () => graph.getPlugin ? graph.getPlugin('selection') : null

  const isNodeSelected = (node) => {
    const selection = getSelectionPlugin()
    return selection ? selection.isSelected(node) : false
  }

  const togglePortsVisibility = (node, visible) => {
    if (!node) return
    const ports = node.getPorts()

    const applyChanges = () => {
      ports.forEach(port => {
        try {
          node.setPortProp(port.id, 'attrs/circle/visibility', visible ? 'visible' : 'hidden')
        } catch (e) {
          // setPortProp 不可用时忽略
        }
      })
    }

    // 用 history.ignore 包裹，避免端口显隐操作进入撤销栈
    if (graph.history && typeof graph.history.ignore === 'function') {
      graph.history.ignore(applyChanges)
    } else {
      applyChanges()
    }
  }

  graph.on('node:mouseenter', ({ node }) => {
    if (graph.isViewMode) return
    togglePortsVisibility(node, true)
  })

  graph.on('node:mouseleave', ({ node }) => {
    if (graph.isViewMode) return
    if (!node) return
    if (isNodeSelected(node)) return
    togglePortsVisibility(node, false)
  })

  graph.on('node:selected', ({ node }) => {
    if (graph.isViewMode) return
    togglePortsVisibility(node, true)
    // 设置选中状态，AgentNode.vue 通过 change:data 事件响应样式变化
    if (node.getData) {
      const data = node.getData()
      if (!data || !data.selected) {
        node.setData({ selected: true })
      }
    }
  })

  graph.on('node:unselected', ({ node }) => {
    if (graph.isViewMode) return
    togglePortsVisibility(node, false)
    // 清除选中状态
    if (node.getData) {
      const data = node.getData()
      if (data && data.selected) {
        node.setData({ selected: false })
      }
    }
  })

  // === 连线工具动态显示（悬停时出现删除按钮，移开时消失）===
  // 注意：addTools / removeTool 会修改 edge 数据，需要排除出撤销历史
  const EDGE_REMOVE_TOOL = {
    name: 'button-remove',
    args: {
      distance: -30,
      attrs: {
        cursor: 'pointer',
        fill: '#FF4D4F',
        stroke: '#FF4D4F',
        r: 10
      }
    }
  }

  const ignoreHistory = (fn) => {
    if (graph.history && typeof graph.history.ignore === 'function') {
      graph.history.ignore(fn)
    } else {
      fn()
    }
  }

  const addEdgeTools = (edge) => {
    if (!edge.hasTool('button-remove')) {
      ignoreHistory(() => edge.addTools([EDGE_REMOVE_TOOL]))
    }
  }

  const removeEdgeTools = (edge) => {
    if (edge.hasTool('button-remove')) {
      ignoreHistory(() => edge.removeTool('button-remove'))
    }
  }

  graph.on('edge:mouseenter', ({ edge }) => {
    if (graph.isViewMode) return
    addEdgeTools(edge)
  })

  graph.on('edge:mouseleave', ({ edge }) => {
    if (graph.isViewMode) return
    const selection = getSelectionPlugin()
    if (selection && selection.isSelected(edge)) return
    removeEdgeTools(edge)
  })

  graph.on('edge:selected', ({ edge }) => {
    if (graph.isViewMode) return
    addEdgeTools(edge)
  })

  graph.on('edge:unselected', ({ edge }) => {
    if (graph.isViewMode) return
    removeEdgeTools(edge)
  })

  // === 手动拖拽连线时，动态调整 padding 避免重叠 ===
  graph.on('edge:connected', ({ edge }) => {
    const s = edge.getSource()
    const t = edge.getTarget()
    const sId = s && s.cell ? s.cell : s
    const tId = t && t.cell ? t.cell : t
    if (!sId || !tId) return

    // 找到同一对节点间的所有连线（包括这条新的），重新分配 padding
    const parallelEdges = graph.getEdges().filter(e => {
      const es = e.getSource()
      const et = e.getTarget()
      const esId = es && es.cell ? es.cell : es
      const etId = et && et.cell ? et.cell : et
      return (esId === sId && etId === tId) || (esId === tId && etId === sId)
    })

    parallelEdges.forEach((e, index) => {
      const newPadding = 10 + index * 18
      e.setRouter({
        name: 'manhattan',
        args: {
          step: 16,
          padding: newPadding,
          maxDirectionChange: 90
        }
      })
    })
  })

  return graph
}

// ===================== 节点操作 =====================

/**
 * 安全获取节点数据（X6 3.x 使用 getData()）
 * @param {Node} node - X6 节点实例
 * @returns {Object} 节点数据
 */
export function getNodeData(node) {
  if (!node) return {}
  try {
    return node.getData() || {}
  } catch (e) {
    return {}
  }
}

/**
 * 安全设置节点数据（X6 3.x 使用 setData()）
 * @param {Node} node - X6 节点实例
 * @param {Object} data - 节点数据
 */
export function setNodeData(node, data) {
  if (!node) return
  try {
    node.setData(data)
  } catch (e) {
    console.error('设置节点数据失败:', e)
  }
}

/**
 * 添加 Vue 节点（使用 x6-vue-shape）
 * @param {Graph} graph - X6 Graph 实例
 * @param {Object} options - 节点配置
 * @returns {Node} 创建的节点实例
 */
export function addNode(graph, options) {
  if (!graph) return null

  const {
    id,
    x = 100,
    y = 100,
    width = 240,
    height = 80,
    data = {}
  } = options

  const nodeType = data.nodeType || 'process'
  const typeConfig = NODE_TYPES[nodeType] || NODE_TYPES.process

  const node = graph.addNode({
    id,
    shape: 'agent-vue-node',
    x,
    y,
    width,
    height,
    // x6-vue-shape 通过 node.getData() 传递数据给 Vue 组件
    data: {
      label: data.label || typeConfig.label,
      icon: data.icon || typeConfig.icon,
      nodeType: nodeType,
      color: typeConfig.color,
      bgColor: typeConfig.bgColor,
      borderColor: typeConfig.borderColor,
      dropdownMenus: data.dropdownMenus || [],
      nodeId: id
    },
    // 连接桩：4个方向 group，统一样式；初始左/右各1个
    ports: {
      groups: {
        left: {
          position: 'left',
          attrs: {
            circle: {
              r: 5,
              magnet: true,
              stroke: '#5F95FF',
              strokeWidth: 1.5,
              fill: '#fff',
              visibility: 'hidden'
            }
          }
        },
        right: {
          position: 'right',
          attrs: {
            circle: {
              r: 5,
              magnet: true,
              stroke: '#5F95FF',
              strokeWidth: 1.5,
              fill: '#fff',
              visibility: 'hidden'
            }
          }
        },
        top: {
          position: 'top',
          attrs: {
            circle: {
              r: 5,
              magnet: true,
              stroke: '#5F95FF',
              strokeWidth: 1.5,
              fill: '#fff',
              visibility: 'hidden'
            }
          }
        },
        bottom: {
          position: 'bottom',
          attrs: {
            circle: {
              r: 5,
              magnet: true,
              stroke: '#5F95FF',
              strokeWidth: 1.5,
              fill: '#fff',
              visibility: 'hidden'
            }
          }
        }
      },
      items: [
        { id: 'port-left-0', group: 'left' },
        { id: 'port-right-0', group: 'right' }
      ]
    }
  })

  return node
}

// ===================== 连线操作 =====================

/**
 * 获取两节点之间已有的连线数量（双向）
 */
function getParallelEdgeCount(graph, sourceId, targetId) {
  if (!graph) return 0
  return graph.getEdges().filter(e => {
    const s = e.getSource()
    const t = e.getTarget()
    const sId = s && s.cell ? s.cell : s
    const tId = t && t.cell ? t.cell : t
    return (sId === sourceId && tId === targetId) || (sId === targetId && tId === sourceId)
  }).length
}

/**
 * 添加连线（X6 3.x）
 * @param {Graph} graph - X6 Graph 实例
 * @param {Object} options - 连线配置
 * @returns {Edge} 创建的连线实例
 */
export function addEdge(graph, options) {
  if (!graph) return null

  const {
    id,
    source,
    target,
    sourcePort,
    targetPort,
    label
  } = options

  // 根据同一对节点间已有连线数量，动态调整 padding，避免路径重叠
  const existingCount = getParallelEdgeCount(graph, source, target)
  const dynamicPadding = 10 + existingCount * 18

  const edge = graph.addEdge({
    id,
    shape: 'agent-edge',
    router: {
      name: 'manhattan',
      args: {
        step: 16,
        padding: dynamicPadding,
        maxDirectionChange: 90
      }
    },
    connector: 'rounded',
    source: sourcePort ? { cell: source, port: sourcePort } : source,
    target: targetPort ? { cell: target, port: targetPort } : target,
    // X6 3.x: 使用 labels 数组配置标签
    labels: label ? [{
      attrs: {
        text: {
          text: label,
          fill: '#333',
          fontSize: 12,
          fontWeight: 400
        }
      }
    }] : [],
    attrs: {
      line: {
        stroke: '#5F95FF',
        strokeWidth: 2,
        targetMarker: {
          name: 'classic',
          width: 10,
          height: 6
        }
      }
    },
    // 初始不添加删除按钮，改为鼠标悬停时动态添加
    tools: []
  })

  return edge
}

// ===================== 节点关系查询 =====================

/**
 * 获取节点的父子关系
 * @param {Graph} graph - X6 Graph 实例
 * @param {string} nodeId - 节点 ID
 * @returns {Object} 父子节点信息
 */
export function getNodeRelations(graph, nodeId) {
  if (!graph) return { parentNodes: [], childNodes: [], edges: [] }

  const edges = graph.getEdges()
  const parentNodes = []
  const childNodes = []

  edges.forEach(edge => {
    const source = edge.getSourceCellId()
    const target = edge.getTargetCellId()

    if (target === nodeId) {
      const node = graph.getCellById(source)
      if (node) {
        parentNodes.push({
          id: source,
          label: getNodeData(node).label || ''
        })
      }
    }

    if (source === nodeId) {
      const node = graph.getCellById(target)
      if (node) {
        childNodes.push({
          id: target,
          label: getNodeData(node).label || ''
        })
      }
    }
  })

  return {
    parentNodes,
    childNodes,
    edges: edges.map(e => ({
      id: e.id,
      source: e.getSourceCellId(),
      target: e.getTargetCellId()
    }))
  }
}

export default {
  createGraph,
  getNodeData,
  setNodeData,
  addNode,
  addEdge,
  getNodeRelations
}
