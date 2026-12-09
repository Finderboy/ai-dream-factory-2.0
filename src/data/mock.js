// 演示数据：核心链路页面共用的模拟数据
// 后续接后端时，把这些常量替换为接口请求即可

export const accountInfo = {
  company: '摘星AI',
  plan: '企业专业版',
  points: 128600,
  pointsUsed: 37400,
  verified: true
}

export const quickEntries = [
  { key: 'prompt', title: '提示词生成', desc: 'AI 对话式生成视频提示词', icon: 'bulb', route: '/prompt', color: '#ffb457' },
  { key: 'scene', title: '视频场景', desc: '配置角色 / 图片 / 提示词', icon: 'scene', route: '/scene', color: '#9b7bff' },
  { key: 'batch', title: '批量创作', desc: '按计划批量生成视频', icon: 'thunderbolt', route: '/batch', color: '#ff7a9c' },
  { key: 'publish', title: '发布任务', desc: '多账号矩阵一键发布', icon: 'rocket', route: '/publish', color: '#4fc3a1' }
]

export const promptTemplates = [
  { id: 1, cat: '口播带货', title: '产品卖点 30 秒口播', tag: '带货', uses: 1280 },
  { id: 2, cat: '口播带货', title: '新品发布开场白', tag: '新品', uses: 864 },
  { id: 3, cat: '知识科普', title: '行业干货一分钟讲解', tag: '科普', uses: 2310 },
  { id: 4, cat: '知识科普', title: '常见问题解答', tag: '问答', uses: 976 },
  { id: 5, cat: '剧情短片', title: '反转剧情开场', tag: '剧情', uses: 512 },
  { id: 6, cat: '剧情短片', title: '情感对白片段', tag: '情感', uses: 438 }
]

export const myPrompts = [
  { id: 1, title: '美妆产品种草口播', cat: '口播带货', updated: '2026-12-08 10:24' },
  { id: 2, title: '企业宣传开场', cat: '品牌宣传', updated: '2026-12-07 16:02' },
  { id: 3, title: '母婴用品场景脚本', cat: '剧情短片', updated: '2026-12-06 09:41' }
]

export const roles = [
  { id: 1, name: '智青', type: '青年女性', emoji: '👩🏻‍💼', bg: 'linear-gradient(160deg,#e8eef5,#c7d4e2)' },
  { id: 2, name: '明远', type: '青年男性', emoji: '👨🏻', bg: 'linear-gradient(160deg,#f0e6d8,#d9c3a5)' },
  { id: 3, name: '慧兰', type: '中年女性', emoji: '👩🏻', bg: 'linear-gradient(160deg,#f7e0d8,#e8b7a6)' },
  { id: 4, name: '建国', type: '中年男性', emoji: '👨🏼‍💼', bg: 'linear-gradient(160deg,#e8e4da,#ccc5b4)' },
  { id: 5, name: '雅雯', type: '青年女性', emoji: '👩🏻‍🦰', bg: 'linear-gradient(160deg,#e9e6de,#cfc9ba)' },
  { id: 6, name: '志强', type: '中年男性', emoji: '👨🏻‍💼', bg: 'linear-gradient(160deg,#e2e7ef,#c0cbdb)' }
]

export const knowledgeGroups = [
  { id: 1, name: '星耀美妆-产品库', desc: '联系方式 / 企业介绍 / 产品卖点', count: 24 },
  { id: 2, name: '母婴用品-品牌库', desc: '联系方式 / 企业介绍 / 产品卖点', count: 18 },
  { id: 3, name: '企业宣传-通用库', desc: '联系方式 / 企业介绍 / 产品卖点', count: 12 }
]

export const scenePresets = [
  { id: 1, name: '简约室内·产品口播', cover: 'linear-gradient(135deg,#efe8ff,#d9c8ff)', emoji: '🛋️' },
  { id: 2, name: '户外街景·生活带货', cover: 'linear-gradient(135deg,#ffe6d6,#ffc9a3)', emoji: '🌆' },
  { id: 3, name: '专业演播室·新闻播报', cover: 'linear-gradient(135deg,#dfe9f5,#b8cde8)', emoji: '🎙️' },
  { id: 4, name: '自然风光·剧情演绎', cover: 'linear-gradient(135deg,#dcf0e4,#a9d8bc)', emoji: '🏞️' }
]

export const createPlans = [
  { id: 1, name: '12月美妆新品推广计划', total: 120, done: 86, status: '进行中' },
  { id: 2, name: '双旦母婴用品种草', total: 80, done: 80, status: '已完成' },
  { id: 3, name: '企业品牌宣传片系列', total: 30, done: 12, status: '进行中' }
]

export const taskStatusMap = {
  running: { text: '创作中', color: 'processing' },
  queued: { text: '排队中', color: 'default' },
  done: { text: '已完成', color: 'success' },
  failed: { text: '失败', color: 'error' }
}

export const createTasks = [
  { id: 'TK20261208001', name: '美妆新品-口播视频 01', role: '智青', size: '9:16', progress: 78, status: 'running', time: '2026-12-08 14:22' },
  { id: 'TK20261208002', name: '美妆新品-口播视频 02', role: '明远', size: '9:16', progress: 45, status: 'running', time: '2026-12-08 14:22' },
  { id: 'TK20261208003', name: '母婴种草-场景视频 03', role: '慧兰', size: '16:9', progress: 100, status: 'done', time: '2026-12-08 11:05' },
  { id: 'TK20261208004', name: '品牌宣传-开场视频', role: '建国', size: '16:9', progress: 100, status: 'done', time: '2026-12-07 17:30' },
  { id: 'TK20261208005', name: '双旦活动-剧情短片', role: '雅雯', size: '9:16', progress: 0, status: 'failed', time: '2026-12-07 15:12' },
  { id: 'TK20261208006', name: '产品卖点-批量创作 06', role: '志强', size: '9:16', progress: 0, status: 'queued', time: '2026-12-08 15:01' }
]

export const videoCategories = ['全部', '美妆产品', '母婴用品', '品牌宣传', '剧情短片']

export const videos = [
  { id: 1, kind: 'video', title: '美妆新品 30 秒口播', cat: '美妆产品', cover: 'linear-gradient(135deg,#b8a4ff,#7c5cff)', emoji: '💄', size: '9:16', duration: '00:32', quality: '1080P', date: '2026-12-08', chapters: 1 },
  { id: 2, kind: 'video', title: '精华液种草短视频', cat: '美妆产品', cover: 'linear-gradient(135deg,#ffcfc0,#ff9e86)', emoji: '🧴', size: '9:16', duration: '00:28', quality: '1080P', date: '2026-12-07', chapters: 1 },
  { id: 3, kind: 'video', title: '母婴用品场景短片', cat: '母婴用品', cover: 'linear-gradient(135deg,#a8e0c8,#5bb894)', emoji: '🍼', size: '16:9', duration: '00:45', quality: '1080P', date: '2026-12-06', chapters: 1 },
  { id: 4, kind: 'drama', title: '企业品牌宣传片', cat: '品牌宣传', cover: 'linear-gradient(135deg,#a8c8f0,#6a8fd0)', emoji: '🏢', size: '16:9', duration: '02:18', quality: '1080P', date: '2026-12-05',
    episodeTitles: ['品牌故事', '研发日常', '产品亮点', '品质检查', '客户案例', '服务团队'] },
  { id: 5, kind: 'drama', title: '情感短剧', cat: '剧情短片', cover: 'linear-gradient(135deg,#f0b8d0,#d4709e)', emoji: '🎬', size: '9:16', duration: '03:42', quality: '1080P', date: '2026-12-04',
    episodeTitles: ['重逢', '旧照片', '未寄出的信', '约定', '意外来客', '坦白', '告别', '又一个春天'] },
  { id: 6, kind: 'video', title: '双旦活动的剧情短片', cat: '剧情短片', cover: 'linear-gradient(135deg,#ffd9a8,#f0a860)', emoji: '🎄', size: '9:16', duration: '00:36', quality: '1080P', date: '2026-12-03', chapters: 1 }
]

export const editedVideos = [
  { id: 1, title: '美妆口播-轨道剪辑版', cat: '美妆产品', cover: 'linear-gradient(135deg,#c4b0ff,#8a6cff)', emoji: '✂️', tracks: 4, duration: '00:30', date: '2026-12-08' },
  { id: 2, title: '品牌宣传片-精剪版', cat: '品牌宣传', cover: 'linear-gradient(135deg,#b0d4f0,#6a9fd0)', emoji: '🎞️', tracks: 8, duration: '02:05', date: '2026-12-07' }
]

export const platforms = [
  { id: 'douyin', name: '抖音', icon: '♪', color: '#161823' },
  { id: 'kuaishou', name: '快手', icon: 'K', color: '#ff6600' },
  { id: 'wechat', name: '视频号', icon: '视', color: '#07c160' },
  { id: 'xiaohongshu', name: '小红书', icon: '红', color: '#ff2442' }
]

export const accounts = [
  { id: 1, platform: '抖音', name: '星耀美妆旗舰店', avatar: '🌟', status: '已授权', fans: '12.8万' },
  { id: 2, platform: '抖音', name: '好物研究所', avatar: '🔍', status: '已授权', fans: '8.6万' },
  { id: 3, platform: '快手', name: '星耀母婴优选', avatar: '🍼', status: '已授权', fans: '5.2万' },
  { id: 4, platform: '视频号', name: '摘星AI官方', avatar: '📺', status: '已授权', fans: '3.4万' },
  { id: 5, platform: '小红书', name: '慧兰的种草日记', avatar: '💄', status: '待授权', fans: '—' }
]

export const publishRecords = [
  { id: 'PB2026120801', video: '美妆新品 30 秒口播', account: '星耀美妆旗舰店', platform: '抖音', time: '2026-12-08 15:30', status: 'success' },
  { id: 'PB2026120802', video: '美妆新品 30 秒口播', account: '好物研究所', platform: '抖音', time: '2026-12-08 15:30', status: 'success' },
  { id: 'PB2026120803', video: '母婴用品场景短片', account: '星耀母婴优选', platform: '快手', time: '2026-12-08 14:12', status: 'success' },
  { id: 'PB2026120704', video: '企业品牌宣传片·上集', account: '摘星AI官方', platform: '视频号', time: '2026-12-07 18:20', status: 'failed' },
  { id: 'PB2026120705', video: '精华液种草短视频', account: '慧兰的种草日记', platform: '小红书', time: '2026-12-07 16:45', status: 'running' }
]

export const publishStatusMap = {
  success: { text: '发布成功', color: 'success' },
  failed: { text: '发布失败', color: 'error' },
  running: { text: '发布中', color: 'processing' }
}

export const flowSteps = [
  { title: '提示词', desc: '生成或提炼', route: '/prompt' },
  { title: '视频场景', desc: '选角色/图片', route: '/scene' },
  { title: '批量创作', desc: '按计划生成', route: '/batch' },
  { title: '创作记录', desc: '查看进度', route: '/records' },
  { title: '视频集', desc: '1080P成片', route: '/videos' },
  { title: '发布任务', desc: '矩阵分发', route: '/publish' }
]
