const projectsKey = 'dreamfactory-drama:projects'
const timeFormat = new Intl.DateTimeFormat('sv-SE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Shanghai'
})

export const dramaStyles = [
  ['urban-realist', '真人都市写实'],
  ['urban-film', '真人都市影像'],
  ['period-realist', '真人古风写实'],
  ['chinese-anime', '国风二次元'],
  ['romance-anime', '都市言情二次元'],
  ['retro-anime', '90 年代日式动画'],
  ['cyberpunk', '3D 国风赛博'],
  ['chinese-3d', '3D 国风'],
  ['animation-3d', '3D 动画渲染'],
  ['stop-motion', '3D 定格动画'],
  ['flat-2d', '2D 扁平风']
].map(([id, label]) => ({ id, label, image: `/assets/drama/${id}.jpg` }))

export const dramaAssetExamples = {
  roles: [
    { id: 'reference-qing', name: '许青', description: '短发、米色风衣，说话平静，善于观察细节。', image: '/assets/roles/role-1.webp' },
    { id: 'reference-yuan', name: '沈远', description: '习惯随身携带相机。遇到朋友时笑容自然，擅长用照片记录生活。', image: '/assets/roles/role-2.webp' },
    { id: 'reference-ning', name: '夏宁', description: '长发、浅色围巾，性格开朗，是小组同行的伙伴。', image: '/assets/roles/role-5.webp' }
  ],
  scenes: [
    { id: 'reference-autumn-path', name: '秋日小径', description: '红叶覆盖的小径，午后暖光落在石墙和台阶上。', image: '/assets/drama/autumn-path.jpg' },
    { id: 'reference-street', name: '都市街景', description: '用街道和建筑的宽景建立空间，镜头缓慢推进。', image: '/assets/drama/urban-film.jpg' },
    { id: 'reference-living-room', name: '自然光客厅', description: '窗边的光线从侧面照进室内，适合安静的对话镜头。', image: '/assets/materials/interior.webp' },
    { id: 'reference-studio', name: '深蓝演播间', description: '深蓝色背景与中性的轮廓光，适合人物访谈与近景。', image: '/assets/materials/studio.webp' }
  ],
  props: [
    { id: 'reference-box', name: '缎带礼盒', description: '带细缎带的盒子，适合用特写交代角色之间的礼物。', image: '/assets/materials/prop.webp' },
    { id: 'reference-bottle', name: '玻璃瓶', description: '透明小瓶，在自然光下突出材质和高光。', image: '/assets/materials/serum.webp' }
  ]
}

export const dramaPreviewImages = [
  '/assets/drama/autumn-path.jpg',
  '/assets/drama/urban-film.jpg',
  '/assets/drama/urban-realist.jpg',
  '/assets/materials/interior.webp'
]

export const dramaDemoVideo = '/assets/materials/studio.mp4'

export function createDramaId(prefix = 'drama') {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${prefix}-${id}`
}

export function createDramaEpisode(number = 1) {
  return {
    id: createDramaId('episode'),
    name: typeof number === 'string' ? number : `第 ${number} 集`,
    script: '',
    assets: { roles: [], scenes: [], props: [] },
    shots: [],
    output: false
  }
}

export function formatDramaTime(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : timeFormat.format(date)
}

export function createDramaProject({ name, ratio = '16:9', model = 'local', style = dramaStyles[0].id } = {}) {
  const now = new Date()
  const timestamp = now.toISOString()
  const firstEpisode = createDramaEpisode()
  return {
    id: createDramaId(),
    name: name?.trim() || `新项目 ${formatDramaTime(now)}`,
    ratio,
    model,
    style,
    activeEpisodeId: firstEpisode.id,
    episodes: [firstEpisode],
    assetHistory: [],
    createdAt: timestamp,
    updatedAt: timestamp
  }
}

export function getDramaProjectCover(project) {
  for (const episode of project.episodes) {
    const image = episode.shots.find((shot) => shot.image)?.image
      || episode.assets.scenes.find((asset) => asset.image)?.image
    if (image) return image
  }
  return dramaStyles.find(({ id }) => id === project.style)?.image || '/assets/home/launch-drama.webp'
}

function isDramaProject(project) {
  return typeof project?.id === 'string'
    && typeof project.name === 'string'
    && Array.isArray(project.episodes)
    && project.episodes.length > 0
    && project.episodes.every((episode) => typeof episode?.id === 'string'
      && typeof episode.script === 'string'
      && Array.isArray(episode.shots)
      && ['roles', 'scenes', 'props'].every((kind) => Array.isArray(episode.assets?.[kind])))
}

export function readDramaProjects() {
  const stored = localStorage.getItem(projectsKey)
  if (stored === null) return []

  const projects = JSON.parse(stored)
  if (!Array.isArray(projects) || !projects.every(isDramaProject)) {
    throw new Error('Invalid saved drama projects')
  }
  return projects
}

export function saveDramaProject(project) {
  if (!isDramaProject(project)) throw new Error('Invalid drama project')

  const projects = readDramaProjects()
  const snapshot = { ...project, updatedAt: new Date().toISOString() }
  const serialized = JSON.stringify([snapshot, ...projects.filter(({ id }) => id !== snapshot.id)])
  localStorage.setItem(projectsKey, serialized)
  return JSON.parse(serialized)[0]
}
