import { createAssetId, savedRef } from './assetStore'

export const uncategorizedVideoFolder = 'uncategorized'
export const videoFolders = savedRef('video-folders', [])

export function createVideoFolder(name) {
  const title = name.trim()
  if (!title || title === '未分类') return null
  const existing = videoFolders.value.find((folder) => folder.name === title)
  if (existing) return existing

  const folder = { id: createAssetId('video-folder'), name: title }
  videoFolders.value.push(folder)
  return folder
}

export function videoFolderName(id) {
  return videoFolders.value.find((folder) => folder.id === id)?.name || '未分类'
}
