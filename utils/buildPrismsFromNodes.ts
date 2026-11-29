import type { CapacityMeshNode } from "../lib/types"
import { contiguousRuns } from "./contiguousRuns"

/** Build prisms by grouping identical XY nodes across contiguous Z */
export function buildPrismsFromNodes(
  nodes: CapacityMeshNode[],
  fallbackLayerCount: number,
): Array<{
  minX: number
  maxX: number
  minY: number
  maxY: number
  z0: number
  z1: number
  nodes: CapacityMeshNode[]
}> {
  const groups = new Map<
    string,
    {
      cx: number
      cy: number
      w: number
      h: number
      nodesByZ: Map<number, CapacityMeshNode[]>
      fallbackNodes: CapacityMeshNode[]
    }
  >()
  for (const node of nodes) {
    const cxKey = (Number(node.center.x.toFixed(8)) + 0).toFixed(8)
    const cyKey = (Number(node.center.y.toFixed(8)) + 0).toFixed(8)
    const wKey = (Number(node.width.toFixed(8)) + 0).toFixed(8)
    const hKey = (Number(node.height.toFixed(8)) + 0).toFixed(8)
    const xyKey = `${cxKey}|${cyKey}|${wKey}|${hKey}`

    let group = groups.get(xyKey)
    if (!group) {
      group = {
        cx: node.center.x,
        cy: node.center.y,
        w: node.width,
        h: node.height,
        nodesByZ: new Map(),
        fallbackNodes: [],
      }
      groups.set(xyKey, group)
    }

    if (node.availableZ && node.availableZ.length > 0) {
      for (const z of new Set(node.availableZ)) {
        const list = group.nodesByZ.get(z)
        if (list) list.push(node)
        else group.nodesByZ.set(z, [node])
      }
    } else {
      group.fallbackNodes.push(node)
    }
  }

  const prisms: Array<{
    minX: number
    maxX: number
    minY: number
    maxY: number
    z0: number
    z1: number
    nodes: CapacityMeshNode[]
  }> = []
  for (const group of groups.values()) {
    const minX = group.cx - group.w / 2
    const maxX = group.cx + group.w / 2
    const minY = group.cy - group.h / 2
    const maxY = group.cy + group.h / 2

    if (group.fallbackNodes.length > 0) {
      prisms.push({
        minX,
        maxX,
        minY,
        maxY,
        z0: 0,
        z1: Math.max(1, fallbackLayerCount),
        nodes: group.fallbackNodes,
      })
    }

    const runs = contiguousRuns(Array.from(group.nodesByZ.keys()))
    for (const run of runs) {
      const runNodes: CapacityMeshNode[] = []
      const seenNodes = new Set<CapacityMeshNode>()
      for (const z of run) {
        for (const node of group.nodesByZ.get(z) ?? []) {
          if (!seenNodes.has(node)) {
            seenNodes.add(node)
            runNodes.push(node)
          }
        }
      }
      const firstZ = run[0]
      const lastZ = run[run.length - 1]
      if (firstZ === undefined || lastZ === undefined) continue
      prisms.push({
        minX,
        maxX,
        minY,
        maxY,
        z0: firstZ,
        z1: lastZ + 1,
        nodes: runNodes,
      })
    }
  }
  return prisms
}
