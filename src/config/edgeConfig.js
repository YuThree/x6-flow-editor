/**
 * 连线配置
 * 定义连线的默认样式和行为
 */

// 示例连线数据
// 每条连线指定 sourcePort / targetPort，确保从连接桩引出
// 注意：port id 格式为 port-{group}-{index}，由 addNode / handleSetPorts 生成
export const sampleEdges = [
  {
    id: 'edge-1',
    source: 'node-start',
    target: 'node-process-1',
    sourcePort: 'port-right-0',
    targetPort: 'port-left-0',
    label: '下一步'
  },
  {
    id: 'edge-2',
    source: 'node-process-1',
    target: 'node-decision',
    sourcePort: 'port-right-0',
    targetPort: 'port-left-0',
    label: '处理后'
  },
  {
    id: 'edge-3',
    source: 'node-decision',
    target: 'node-end',
    sourcePort: 'port-right-0',
    targetPort: 'port-left-0',
    label: '满足条件'
  }
]

export default {
  sampleEdges
}
