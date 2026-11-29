import { expect, test } from "bun:test"
import type { CapacityMeshNode } from "../lib/types"
import { buildPrismsFromNodes } from "../utils/buildPrismsFromNodes"

test("merges identical-XY nodes across contiguous Z layers and isolates non-contiguous runs", () => {
  const nodeZ0: CapacityMeshNode = {
    capacityMeshNodeId: "n0",
    center: { x: 2, y: 4 },
    width: 6,
    height: 8,
    layer: "top",
    availableZ: [0],
  }
  const nodeZ1: CapacityMeshNode = {
    capacityMeshNodeId: "n1",
    center: { x: 2, y: 4 },
    width: 6,
    height: 8,
    layer: "inner1",
    availableZ: [1],
  }
  const nodeZ3: CapacityMeshNode = {
    capacityMeshNodeId: "n3",
    center: { x: 2, y: 4 },
    width: 6,
    height: 8,
    layer: "bottom",
    availableZ: [3],
  }

  const prisms = buildPrismsFromNodes([nodeZ0, nodeZ1, nodeZ3], 4)

  expect(prisms).toEqual([
    {
      minX: -1,
      maxX: 5,
      minY: 0,
      maxY: 8,
      z0: 0,
      z1: 2,
      nodes: [nodeZ0, nodeZ1],
    },
    {
      minX: -1,
      maxX: 5,
      minY: 0,
      maxY: 8,
      z0: 3,
      z1: 4,
      nodes: [nodeZ3],
    },
  ])
})

test("uses fallbackLayerCount when availableZ is empty", () => {
  const fallbackNode: CapacityMeshNode = {
    capacityMeshNodeId: "n_empty",
    center: { x: 0, y: 0 },
    width: 4,
    height: 4,
    layer: "top",
    availableZ: [],
  }

  const prisms = buildPrismsFromNodes([fallbackNode], 4)

  expect(prisms).toEqual([
    {
      minX: -2,
      maxX: 2,
      minY: -2,
      maxY: 2,
      z0: 0,
      z1: 4,
      nodes: [fallbackNode],
    },
  ])
})
