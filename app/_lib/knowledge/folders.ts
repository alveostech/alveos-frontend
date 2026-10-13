import type { KnowledgeFolder } from "./types"

/** Every folder id under `folderId`, `folderId` included. */
export const descendantFolderIds = (
  folders: KnowledgeFolder[],
  folderId: number,
): Set<number> => {
  const ids = new Set([folderId])
  let grew = true
  while (grew) {
    grew = false
    for (const folder of folders) {
      if (folder.parentId !== null && ids.has(folder.parentId) && !ids.has(folder.id)) {
        ids.add(folder.id)
        grew = true
      }
    }
  }
  return ids
}

/** The folders from the space root down to `folderId`, both included. */
export const folderPath = (
  folders: KnowledgeFolder[],
  folderId: number | null,
): KnowledgeFolder[] => {
  const path: KnowledgeFolder[] = []
  let current = folders.find((folder) => folder.id === folderId)
  while (current) {
    path.unshift(current)
    current = folders.find((folder) => folder.id === current?.parentId)
  }
  return path
}
