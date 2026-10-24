"use client"

import { useState } from "react"

/**
 * The order of a board's cards, rearranged by dragging; held locally until it
 * can be saved. Until the first move, items keep the order they came in.
 */
export const useBoardOrder = () => {
  const [order, setOrder] = useState<number[] | null>(null)

  /** `items` in board order. */
  const sort = <Item extends { id: number }>(items: Item[]): Item[] => {
    if (!order) {
      return items
    }
    // Items the order doesn't know yet (e.g. new ones) go last.
    const rank = (id: number) => {
      const index = order.indexOf(id)
      return index === -1 ? order.length : index
    }
    return [...items].sort((a, b) => rank(a.id) - rank(b.id))
  }

  /**
   * Puts `id` at `index` among `columnIds`: the cards of the column it was
   * dropped on, in board order, without itself. `allIds` is every card, in board order.
   */
  const place = (allIds: number[], id: number, columnIds: number[], index: number) => {
    const without = allIds.filter((candidate) => candidate !== id)
    const anchor =
      columnIds.length === 0
        ? without.length
        : index < columnIds.length
          ? without.indexOf(columnIds[index])
          : without.indexOf(columnIds[columnIds.length - 1]) + 1
    setOrder([...without.slice(0, anchor), id, ...without.slice(anchor)])
  }

  return { sort, place }
}
