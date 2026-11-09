"use client"

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { ChevronRight, type LucideIcon } from "lucide-react"

export type TreeNode = {
  id: string
  label: string
  icon?: LucideIcon
  /** Trailing content on the row, e.g. a count or a lock icon. */
  meta?: ReactNode
  children?: TreeNode[]
}

type TreeViewProps = {
  nodes: TreeNode[]
  selectedId?: string | null
  onSelect: (id: string) => void
  /** Labels the tree for screen readers. */
  label: string
  defaultExpandedIds?: string[]
  className?: string
}

type VisibleNode = { node: TreeNode, parentId: string | null }

const INDENT_PX = 12

/** Ids of the nodes on the way down to `targetId`, excluded. */
const findAncestorIds = (
  nodes: TreeNode[],
  targetId: string,
  ancestors: string[] = [],
): string[] | null => {
  for (const node of nodes) {
    if (node.id === targetId) {
      return ancestors
    }
    const found = findAncestorIds(node.children ?? [], targetId, [
      ...ancestors,
      node.id,
    ])
    if (found) {
      return found
    }
  }
  return null
}

/**
 * Hierarchical list of any depth, following the WAI-ARIA treeview pattern:
 * one tab stop, arrow keys to move, Right/Left to expand/collapse. Selecting
 * a node expands it, and the selected node's ancestors are expanded whenever
 * the selection changes, so it's always in view.
 */
export const TreeView = ({
  nodes,
  selectedId,
  onSelect,
  label,
  defaultExpandedIds = [],
  className,
}: TreeViewProps) => {
  const [expanded, setExpanded] = useState(() => new Set(defaultExpandedIds))
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const itemsRef = useRef(new Map<string, HTMLLIElement>())

  const [revealedId, setRevealedId] = useState<string | null>(null)
  if (selectedId && selectedId !== revealedId) {
    setRevealedId(selectedId)
    const ancestors = findAncestorIds(nodes, selectedId)
    if (ancestors?.some((id) => !expanded.has(id))) {
      setExpanded((current) => new Set([...current, ...ancestors]))
    }
  }

  const visible: VisibleNode[] = []
  const collect = (list: TreeNode[], parentId: string | null) => {
    for (const node of list) {
      visible.push({ node, parentId })
      if (node.children?.length && expanded.has(node.id)) {
        collect(node.children, node.id)
      }
    }
  }
  collect(nodes, null)

  const isVisible = (id: string | null | undefined) =>
    !!id && visible.some(({ node }) => node.id === id)
  const tabStopId = isVisible(focusedId)
    ? focusedId
    : isVisible(selectedId)
      ? selectedId
      : (visible[0]?.node.id ?? null)

  const setNodeExpanded = (id: string, value: boolean) =>
    setExpanded((current) => {
      const next = new Set(current)
      if (value) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })

  const focusNode = (id: string) => {
    setFocusedId(id)
    itemsRef.current.get(id)?.focus()
  }

  const select = (node: TreeNode) => {
    setFocusedId(node.id)
    if (node.children?.length) {
      setNodeExpanded(node.id, true)
    }
    onSelect(node.id)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const index = visible.findIndex(({ node }) => node.id === tabStopId)
    if (index === -1) {
      return
    }
    const { node, parentId } = visible[index]
    const hasChildren = !!node.children?.length
    const isExpanded = expanded.has(node.id)

    const handled = (() => {
      switch (event.key) {
        case "ArrowDown":
          if (index < visible.length - 1) {
            focusNode(visible[index + 1].node.id)
          }
          return true
        case "ArrowUp":
          if (index > 0) {
            focusNode(visible[index - 1].node.id)
          }
          return true
        case "ArrowRight":
          if (hasChildren && !isExpanded) {
            setNodeExpanded(node.id, true)
          } else if (hasChildren) {
            focusNode(visible[index + 1].node.id)
          }
          return true
        case "ArrowLeft":
          if (hasChildren && isExpanded) {
            setNodeExpanded(node.id, false)
          } else if (parentId) {
            focusNode(parentId)
          }
          return true
        case "Home":
          focusNode(visible[0].node.id)
          return true
        case "End":
          focusNode(visible[visible.length - 1].node.id)
          return true
        case "Enter":
        case " ":
          select(node)
          return true
        default:
          return false
      }
    })()

    if (handled) {
      event.preventDefault()
    }
  }

  const renderNode = (node: TreeNode, level: number): ReactNode => {
    const Icon = node.icon
    const hasChildren = !!node.children?.length
    const isExpanded = expanded.has(node.id)
    const selected = node.id === selectedId

    return (
      <li
        key={node.id}
        ref={(element) => {
          if (element) {
            itemsRef.current.set(node.id, element)
          } else {
            itemsRef.current.delete(node.id)
          }
        }}
        role="treeitem"
        aria-level={level}
        aria-selected={selected}
        aria-expanded={hasChildren ? isExpanded : undefined}
        tabIndex={node.id === tabStopId ? 0 : -1}
        onFocus={(event) => {
          if (event.target === event.currentTarget) {
            setFocusedId(node.id)
          }
        }}
        className="outline-none"
      >
        <div
          onClick={() => select(node)}
          style={{ paddingLeft: (level - 1) * INDENT_PX }}
          className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-md pr-2 text-sm [li:focus-visible>&]:outline-2 [li:focus-visible>&]:-outline-offset-2 [li:focus-visible>&]:outline-black dark:[li:focus-visible>&]:outline-zinc-50 ${
            selected
              ? "bg-black/5 font-medium text-black dark:bg-white/10 dark:text-zinc-50"
              : "text-zinc-600 hover:bg-black/[.03] dark:text-zinc-400 dark:hover:bg-white/[.04]"
          }`}
        >
          {hasChildren ? (
            <span
              aria-hidden="true"
              onClick={(event) => {
                event.stopPropagation()
                setFocusedId(node.id)
                setNodeExpanded(node.id, !isExpanded)
              }}
              className="grid size-5 shrink-0 place-items-center rounded text-zinc-500 dark:text-zinc-400 hover:bg-black/5 hover:text-black dark:hover:bg-white/10 dark:hover:text-zinc-50"
            >
              <ChevronRight
                className={`size-3.5 transition-transform ${isExpanded ? "rotate-90" : ""}`}
              />
            </span>
          ) : (
            <span className="size-5 shrink-0" />
          )}
          {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
          <span className="min-w-0 flex-1 truncate">{node.label}</span>
          {node.meta}
        </div>
        {hasChildren && isExpanded && (
          <ul role="group">
            {node.children?.map((child) => renderNode(child, level + 1))}
          </ul>
        )}
      </li>
    )
  }

  return (
    <ul
      role="tree"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className={className}
    >
      {nodes.map((node) => renderNode(node, 1))}
    </ul>
  )
}
