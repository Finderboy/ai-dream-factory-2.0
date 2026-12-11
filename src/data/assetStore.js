import { onScopeDispose, ref, toValue, watch } from 'vue'
import { roles as roleSeeds } from './mock'

const storagePrefix = 'dreamfactory-assets:'

export function readSavedAsset(key, fallback) {
  try {
    const stored = localStorage.getItem(storagePrefix + key)
    return stored === null ? fallback : JSON.parse(stored) ?? fallback
  } catch {
    return fallback
  }
}

export function savedRef(key, initialValue) {
  const state = ref(readSavedAsset(key, initialValue))
  watch(state, (updated) => {
    try {
      localStorage.setItem(storagePrefix + key, JSON.stringify(updated))
    } catch {
      // Preserve the current session state when browser storage is unavailable.
    }
  }, { deep: true })
  return state
}

const initialKnowledgeGroups = [
  {
    id: '1', name: '星耀美妆-产品库',
    productKeywords: '日常护肤\n保湿精华\n滴管精华',
    introduction: '整理星耀美妆的日常护肤产品、成分说明、使用步骤与常见护理场景。',
    qualifications: '按产品归档成分说明、包装标签和可公开的检测材料，供内容制作时核对。',
    sellingPoints: '轻薄质地，适合日常使用。\n滴管设计，便于控制单次用量。\n可搭配品牌保湿系列，构建简单的护理步骤。',
    afterSales: '使用方法和订单问题可通过原购买渠道咨询。反馈包装问题时，可提供订单号和产品照片。',
    applications: '日常保湿护理、护肤步骤演示、新品口播和电商商品介绍。',
    updatedAt: '2026-12-08'
  },
  {
    id: '2', name: '母婴用品-品牌库',
    productKeywords: '母婴用品\n便携收纳\n家庭照护',
    introduction: '整理母婴用品的拆装、清洁、收纳说明，覆盖外出和日常照护场景。',
    qualifications: '按产品型号整理材质说明、使用说明和可公开的检验资料。',
    sellingPoints: '拆装简单，日常清洗方便。\n紧凑设计，适合外出携带。',
    afterSales: '配件、清洁和使用问题可联系购买渠道。咨询时可准备产品型号和订单信息。',
    applications: '家庭日常照护、亲子外出收纳、生活用品使用演示。',
    updatedAt: '2026-12-06'
  },
  {
    id: '3', name: '企业宣传-通用库',
    productKeywords: '日常护理\n家庭生活\n品牌故事',
    introduction: '集中整理星耀生活科技的品牌故事、业务资料和公开案例，供企业宣传时参考。',
    qualifications: '集中归档可公开的企业资质文件和案例授权材料，发布前核对使用范围。',
    sellingPoints: '覆盖个人护理和母婴生活场景。\n为客户提供清晰的使用说明和售后支持。',
    afterSales: '使用问题可反馈给客服或企业对接人。提交问题时可附页面名称、操作步骤和报错截图。',
    applications: '品牌宣传、产品发布、渠道介绍和客户案例。',
    updatedAt: '2026-12-05'
  }
]

export const assetKnowledgeGroups = savedRef('knowledge', initialKnowledgeGroups)
export const assetCompanyProfile = savedRef('company-profile', null)

if (!assetCompanyProfile.value) {
  const exampleIds = new Set(initialKnowledgeGroups.map(({ id }) => id))
  const legacyGroups = assetKnowledgeGroups.value.filter(({ shortName }) => typeof shortName === 'string' && shortName.trim())
  const company = legacyGroups.find(({ id }) => !exampleIds.has(String(id))) ?? legacyGroups[0]

  assetCompanyProfile.value = company ? {
    name: company.shortName.trim(),
    contact: String(company.contact ?? '').trim(),
    phone: String(company.phone ?? '').trim(),
    introduction: String(company.introduction ?? '').trim()
  } : {
    name: '星耀生活科技',
    contact: '林妍',
    phone: '021-5550-0101',
    introduction: '星耀生活科技面向家庭用户提供日常护理和母婴生活用品，关注产品使用体验与日常照护需求。'
  }
}

const roleDetails = [
  ['品牌口播', '表达自然、清晰，适合新品发布、品牌故事和日常口播。'],
  ['产品讲解', '风格沉稳，适合介绍产品功能、步骤与使用场景。'],
  ['品牌口播', '表达亲切、从容，适合生活好物和品牌访谈。'],
  ['产品讲解', '语调稳健，适合企业介绍和专业知识讲解。'],
  ['剧情演绎', '风格轻松鲜活，适合种草内容和生活剧情。'],
  ['剧情演绎', '表达有亲和力，适合生活场景对话和剧情短片。']
]

export const publicAssetRoles = roleSeeds.map((role, index) => ({
  ...role,
  id: String(role.id),
  category: roleDetails[index][0],
  description: roleDetails[index][1],
  image: `/assets/roles/role-${role.id}.webp`,
  updatedAt: '2026-12-08'
}))

export const customAssetRoles = savedRef('roles', [
  {
    id: 'role-brand-host', name: '品牌主理人', type: '青年女性', category: '品牌口播',
    description: '品牌官方视频的固定出镜角色，常用于新品发布和品牌故事。',
    image: '/assets/roles/role-1.webp', source: '智青', updatedAt: '2026-12-08'
  },
  {
    id: 'role-product-host', name: '新品讲解员', type: '青年男性', category: '产品讲解',
    description: '负责用简明步骤讲清产品特点和使用方法。',
    image: '/assets/roles/role-2.webp', source: '明远', updatedAt: '2026-12-06'
  }
])

// Keep existing category strings as IDs so changing a label preserves role assignments.
const defaultRoleCategoryIds = ['品牌口播', '产品讲解', '剧情演绎']
export const assetRoleCategories = savedRef('role-categories', defaultRoleCategoryIds.map((id) => ({ id, label: id })))

for (const id of [...defaultRoleCategoryIds, ...customAssetRoles.value.map((role) => role.category)]) {
  if (typeof id === 'string' && id.trim() && !assetRoleCategories.value.some((category) => category.id === id)) {
    assetRoleCategories.value.push({ id, label: id })
  }
}

export const favoriteAssetRoleIds = savedRef('favorites', ['1'])

export const fixedImageCategories = Object.freeze(['道具', '场景'])

const initialMaterialCategories = { image: [...fixedImageCategories, '产品图', '品牌素材', '未分类'] }
export const assetMaterialCategories = savedRef('material-categories', initialMaterialCategories)

const savedImageCategories = assetMaterialCategories.value.image
const imageCategories = Array.isArray(savedImageCategories) ? savedImageCategories : initialMaterialCategories.image
assetMaterialCategories.value.image = [...new Set([...fixedImageCategories, ...imageCategories, '未分类'])]

export const assetMaterials = savedRef('materials', [
  { id: 'material-serum', name: '焕亮精华产品主图', type: 'image', category: '产品图', src: '/assets/materials/serum.webp', size: 8444, format: 'WEBP', updatedAt: '2026-12-08' },
  { id: 'material-cosmetics', name: '春日护肤产品组合', type: 'image', category: '产品图', src: '/assets/materials/cosmetics.webp', size: 10078, format: 'WEBP', updatedAt: '2026-12-08' },
  { id: 'material-interior', name: '自然光生活客厅', type: 'image', category: '场景', src: '/assets/materials/interior.webp', size: 27888, format: 'WEBP', updatedAt: '2026-12-07' },
  { id: 'material-studio', name: '深蓝访谈演播室', type: 'image', category: '场景', src: '/assets/materials/studio.webp', size: 18734, format: 'WEBP', updatedAt: '2026-12-07' },
  { id: 'material-prop', name: '缎带礼盒道具', type: 'image', category: '道具', src: '/assets/materials/prop.webp', size: 14228, format: 'WEBP', updatedAt: '2026-12-06' },
  { id: 'material-office', name: '总部大楼外景', type: 'image', category: '品牌素材', src: '/assets/materials/office.webp', size: 31724, format: 'WEBP', updatedAt: '2026-12-05' },
  { id: 'material-studio-clip', name: '演播室氛围片段', type: 'video', category: '场景', src: '/assets/materials/studio.mp4', thumbnail: '/assets/materials/studio.webp', size: 61627, format: 'MP4', duration: '00:04', updatedAt: '2026-12-07' },
  { id: 'material-brand-clip', name: '品牌建筑开场镜头', type: 'video', category: '品牌素材', src: '/assets/materials/office.mp4', thumbnail: '/assets/materials/office.webp', size: 63120, format: 'MP4', duration: '00:04', updatedAt: '2026-12-05' }
])

export function assetToday() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date())
}

export function createAssetId(prefix) {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${prefix}-${id}`
}

let databasePromise

function openAssetDatabase() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open('dreamfactory-assets', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('files')
      request.onsuccess = () => {
        const database = request.result
        database.onversionchange = () => {
          database.close()
          databasePromise = undefined
        }
        resolve(database)
      }
      request.onerror = () => reject(request.error)
    }).catch((error) => {
      databasePromise = undefined
      throw error
    })
  }
  return databasePromise
}

async function runFileRequest(mode, operation) {
  const database = await openAssetDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('files', mode)
    const request = operation(transaction.objectStore('files'))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error || request.error)
    transaction.onerror = () => reject(transaction.error || request.error)
  })
}

export function storeAssetFile(id, file) {
  return runFileRequest('readwrite', (files) => files.put(file, id))
}

export function removeAssetFile(id) {
  return runFileRequest('readwrite', (files) => files.delete(id))
}

export function useAssetFileUrls(items) {
  const urls = ref({})
  const pending = new Set()
  let active = true
  let wanted = new Set()

  watch(() => (toValue(items) || []).map(({ blobId }) => blobId).filter(Boolean), (ids) => {
    wanted = new Set(ids)

    for (const [id, url] of Object.entries(urls.value)) {
      if (wanted.has(id)) continue
      URL.revokeObjectURL(url)
      delete urls.value[id]
    }

    for (const id of wanted) {
      if (Object.hasOwn(urls.value, id) || pending.has(id)) continue
      pending.add(id)
      runFileRequest('readonly', (files) => files.get(id))
        .then((file) => {
          if (active && wanted.has(id) && file) urls.value[id] = URL.createObjectURL(file)
        })
        .catch(() => {})
        .finally(() => pending.delete(id))
    }
  }, { immediate: true })

  onScopeDispose(() => {
    active = false
    Object.values(urls.value).forEach((url) => URL.revokeObjectURL(url))
  })

  return urls
}
