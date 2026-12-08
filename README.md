# 摘星 · AI梦工厂（原型）

参考原型截图搭的前端骨架，技术栈：**Vue 3 + Vite + Ant Design Vue**。

> 当前为「大概」版本：布局与视觉沿用参考图，各功能页面先放占位。等你给出每个页面的功能需求后再逐个实现。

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
├─ main.js                 应用入口
├─ App.vue
├─ router/index.js         路由 + 左侧菜单配置（menuItems）
├─ layouts/MainLayout.vue  整体布局：左侧菜单 + 顶部栏 + 登录入口
├─ views/
│  ├─ HomeView.vue         首页：三个 Banner + AI公共人物形象
│  └─ PlaceholderView.vue  其它页面占位
├─ components/
│  └─ LoginModal.vue       登录弹框（紫色品牌风格）
└─ styles/global.css       全局样式与主题色
```

## 已实现

- 左侧 12 项菜单，点击可切换页面
- 首页三个 Banner（AI人物角色定制 / 批量AI视频创作 / AI矩阵营销）
- AI公共人物形象：分类 Tab + 人物卡片 + 翻页
- 右上角「登录」→ 登录弹框（验证码 / 密码两种 Tab）

## 待补充

收到你提供的每个页面功能后，在 `src/views/` 下新建对应视图，并在 `src/router/index.js` 里把该菜单项的 `component` 从 `PlaceholderView` 换成真实视图即可。
