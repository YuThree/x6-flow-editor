/**
 * 节点类型配置
 * 定义不同类型的节点及其默认属性
 */

// 展示模式下可见的菜单项（查看数据）
export const viewModeDropdownMenus = [
  { label: '查看数据', action: 'viewData', icon: 'el-icon-view', showInViewMode: true }
]

// 默认下拉菜单配置（编辑模式）
// showInViewMode: true 表示该菜单项在展示模式下也显示
export const defaultDropdownMenus = [
  { label: '编辑', action: 'edit', icon: 'el-icon-edit' },
  { label: '设置连接桩', action: 'setPorts', icon: 'el-icon-circle-plus-outline' },
  { label: '删除', action: 'delete', icon: 'el-icon-delete' },
  { label: '查看数据', action: 'viewData', icon: 'el-icon-view', showInViewMode: true }
]

// 示例节点数据
export const sampleNodes = [
  {
    id: 'node-start',
    x: 100,
    y: 80,
    width: 200,
    height: 80,
    data: {
      label: '开始',
      nodeType: 'start',
      icon: '▶',
      dropdownMenus: defaultDropdownMenus
    }
  },
  {
    id: 'node-process-1',
    x: 100,
    y: 220,
    width: 200,
    height: 80,
    data: {
      label: '数据处理',
      nodeType: 'process',
      icon: '⚙',
      dropdownMenus: defaultDropdownMenus
    }
  },
  {
    id: 'node-decision',
    x: 100,
    y: 360,
    width: 200,
    height: 80,
    data: {
      label: '条件判断',
      nodeType: 'decision',
      icon: '◆',
      dropdownMenus: defaultDropdownMenus
    }
  },
  {
    id: 'node-end',
    x: 100,
    y: 500,
    width: 200,
    height: 80,
    data: {
      label: '结束',
      nodeType: 'end',
      icon: '⏹',
      dropdownMenus: defaultDropdownMenus
    }
  }
]

export default {
  defaultDropdownMenus,
  sampleNodes
}
