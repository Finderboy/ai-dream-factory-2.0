# 摘星 · AI梦工厂（原型）

基于《系统架构1_整理版.docx》实现的原型，技术栈：**Vue 3 + Vite + Ant Design Vue**。

> 原型覆盖 10 个核心链路页面和「我的 AI 资产」。资产模块的数据和上传文件保存在当前浏览器，AI 写作用示例文案演示。

## 运行

```bash
npm install
npm run dev
```

浏览器打开 http://localhost:5173

构建：`npm run build`

## 目录结构

```
src/
├─ main.js                    应用入口
├─ App.vue
├─ router/index.js            路由 + 左侧分组菜单（menuGroups / flatMenuItems）
├─ layouts/MainLayout.vue     布局：分组菜单 + 面包屑 + 算力显示 + 登录入口
├─ views/
│  ├─ HomeView.vue            首页：账户卡片 + 数据概览 + 快捷入口 + 流程引导
│  ├─ PromptView.vue          AI视频提示词：AI对话生成/提炼 + 模板 + 我的提示词
│  ├─ SceneView.vue           AI视频场景：选角色/图片/提示词 + 尺寸/知识库/关键词
│  ├─ BatchCreateView.vue     批量创作：创作计划 + 批量任务队列进度
│  ├─ CreateRecordsView.vue   AI视频创作记录：筛选 + 进度 + 后续处理
│  ├─ VideoLibraryView.vue    AI视频集：分类 + 卡片 + 分片查看 + 发布
│  ├─ EditedLibraryView.vue   剪辑视频集：轨道剪辑成片管理
│  ├─ AccountAuthView.vue     账户授权：多平台账号授权管理
│  ├─ PublishTaskView.vue     发布任务：引用视频集 + 选账号 + 发布设置
│  ├─ PublishRecordsView.vue  发布记录：状态跟踪 + 详情 + 重试
│  └─ PlaceholderView.vue     其余功能占位页
├─ components/
│  ├─ PageHeader.vue          统一页面头部
│  ├─ StatCard.vue            统计卡片
│  ├─ VideoCover.vue          视频封面
│  └─ LoginModal.vue          登录弹框（紫色品牌风格）
├─ data/mock.js               全部演示数据（后续替换为接口）
└─ styles/global.css          全局样式与主题色
```

## 已实现（核心链路 10 页）

按架构文档的三条关键业务流程组织：

1. **创作主链路**：提示词生成/提炼 → 视频场景配置 → 批量创作（计划+进度）→ 创作记录 → AI视频集（1080P/分片）
2. **二次创作**：轨道剪辑 → 剪辑视频集
3. **发布运营**：账户授权 → 发布任务 → 发布记录

菜单分组覆盖文档全部一级菜单：我的AI资产 / AI视频创作 / AI短剧&漫剧 / 我的视频集 / 矩阵营销 / 用户中心。

## 我的 AI 资产

- `/assets` 资产总览，查看三个模块的资产数量和最近更新。
- `/knowledge` 企业知识库，按分组维护资料，试用 AI 写作并引用到视频场景。
- `/role` AI 角色，浏览和收藏公共角色，上传照片定制角色。
- `/material` 我的素材库，分类上传、预览和管理图片与视频。

## 待补充

- 视频模版
- AI短剧&漫剧创作（角色/道具/场景/剧本/分镜）+ 创作记录
- AI视频二次创作（轨道剪辑器）
- 客户端下载、个人中心、权益明细、消耗算力明细

补充方式：在 `src/views/` 下新建视图，并在 `src/router/index.js` 的 `implementedComponents` 中把对应 `key` 映射到新视图即可。
