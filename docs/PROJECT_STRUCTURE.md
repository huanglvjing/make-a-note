# 项目结构文档

## 📁 目录结构

```
Make a noteApp/
├── src/
│   ├── modules/                    # 功能模块（按业务划分）
│   │   ├── notes/                 # 笔记模块
│   │   │   ├── screens/           # 笔记相关页面
│   │   │   │   ├── NotesListScreen.tsx
│   │   │   │   ├── NoteDetailScreen.tsx
│   │   │   │   └── index.ts
│   │   │   ├── components/        # 笔记相关组件
│   │   │   │   └── index.ts
│   │   │   ├── store/             # 笔记状态管理
│   │   │   │   ├── noteStore.ts
│   │   │   │   └── index.ts
│   │   │   └── types/             # 笔记类型定义
│   │   │       ├── note.types.ts
│   │   │       └── index.ts
│   │   │
│   │   ├── tasks/                 # 任务模块（待开发）
│   │   │   ├── screens/
│   │   │   ├── components/
│   │   │   ├── store/
│   │   │   └── types/
│   │   │
│   │   ├── finance/               # 记账模块（待开发）
│   │   │   ├── screens/
│   │   │   ├── components/
│   │   │   ├── store/
│   │   │   └── types/
│   │   │
│   │   └── common/                # 通用功能模块（待开发）
│   │       ├── screens/
│   │       ├── components/
│   │       ├── store/
│   │       └── types/
│   │
│   ├── components/                # 全局UI组件库
│   │   └── common/
│   │       ├── GlassCard.tsx
│   │       ├── NeonButton.tsx
│   │       ├── CyberBackground.tsx
│   │       └── index.ts
│   │
│   ├── navigation/                # 导航配置
│   │   ├── AppNavigator.tsx      # 主导航容器
│   │   ├── TabNavigator.tsx      # 底部Tab导航
│   │   ├── NotesNavigator.tsx    # 笔记模块导航
│   │   └── index.ts
│   │
│   ├── services/                  # 服务层
│   │   ├── storage/
│   │   │   ├── AsyncStorageService.ts
│   │   │   ├── BackupService.ts
│   │   │   └── index.ts
│   │   ├── notifications/
│   │   │   ├── NotificationService.ts
│   │   │   └── index.ts
│   │   └── index.ts
│   │
│   ├── hooks/                     # 自定义Hooks
│   │   ├── useDebounce.ts
│   │   └── index.ts
│   │
│   ├── utils/                     # 工具函数
│   │   ├── date.ts
│   │   ├── format.ts
│   │   ├── validation.ts
│   │   └── index.ts
│   │
│   ├── constants/                 # 全局常量
│   │   ├── theme.ts
│   │   ├── storageKeys.ts
│   │   └── index.ts
│   │
│   ├── screens/                   # 通用页面
│   │   ├── SplashScreen.tsx
│   │   └── index.ts
│   │
│   └── types/                     # 全局类型定义（待添加）
│
├── assets/                        # 静态资源
├── docs/                          # 文档
├── App.tsx                        # 应用入口
├── package.json                   # 依赖配置
└── tsconfig.json                  # TypeScript 配置
```

---

## ✅ 已完成功能

### 1. 模块化架构
- ✅ 按业务划分模块（notes、tasks、finance、common）
- ✅ 每个模块独立包含 screens、components、store、types
- ✅ 统一的导航系统
- ✅ 分层的服务层架构

### 2. 启动页面（SplashScreen）
- ✅ 赛博朋克风格设计
- ✅ 动画效果：淡入、缩放、呼吸光晕
- ✅ 自动加载数据
- ✅ 最小显示时间 2 秒

### 3. 笔记列表页（NotesListScreen）
- ✅ 式层级结构展示
- ✅ 父页面和子页面支持
- ✅ 展开/收起子页面
- ✅ 搜索功能
- ✅ 收藏和置顶标识
- ✅ 空状态提示
- ✅ 悬浮创建按钮（FAB）
- ✅ 玻璃拟态卡片设计

### 4. 笔记详情/编辑页（NoteDetailScreen）
- ✅ 沉浸式编辑体验
- ✅ 大标题输入区域
- ✅ 块编辑器（Block Editor）
- ✅ 创建子页面功能
- ✅ 子页面列表展示
- ✅ 工具栏：返回、置顶、收藏、删除
- ✅ 元信息显示（创建时间、更新时间）
- ✅ 自动保存

### 5. 状态管理（Zustand + Services）
- ✅ 笔记 CRUD 操作
- ✅ 本地持久化（AsyncStorage）
- ✅ 筛选和排序
- ✅ 子页面管理
- ✅ 收藏和置顶功能
- ✅ 统一的存储服务层

### 6. 导航系统
- ✅ Tab 导航（底部导航栏）
- ✅ Stack 导航（页面堆栈）
- ✅ 模块化导航配置

### 7. 服务层
- ✅ AsyncStorageService（统一存储服务）
- ✅ BackupService（备份/恢复服务）
- ✅ NotificationService（通知服务）

### 8. 工具层
- ✅ useDebounce Hook
- ✅ 日期格式化工具
- ✅ 通用格式化工具
- ✅ 验证工具函数

### 9. 设计系统
- ✅ 赛博朋克主题配色
- ✅ 玻璃拟态（Glassmorphism）
- ✅ 霓虹强调色
- ✅ 统一的间距系统
- ✅ 统一的动画时长
- ✅ 阴影和光晕效果

---

## 🎨 设计特点

### 视觉风格
- **背景色**: 深色基调（#000000, #0D0D0D, #1A1A1A）
- **霓虹色**: 红色（#FF1744）、橙色（#FF6B35）
- **玻璃质感**: 半透明背景 + 柔和边框
- **文本**: 白色主文本 + 渐变次要文本

### 交互体验
- 页面转场：淡入淡出
- 按钮反馈：缩放 + 透明度变化
- 卡片悬停：轻微抬起效果
- 列表展开：平滑动画

---

## 🔧 技术栈

### 核心框架
- React Native 0.81.5
- Expo SDK 54
- TypeScript 5.9.2

### 状态管理
- Zustand 5.0.10
- AsyncStorage 2.2.0

### 导航
- React Navigation 7.x
- Bottom Tabs Navigator
- Stack Navigator

### UI 库
- NativeWind 2.0.11
- Expo Linear Gradient
- Expo Vector Icons

### 工具库
- date-fns（日期格式化）
- uuid（唯一 ID 生成）

---

## 📝 数据结构

### Note（笔记页面）
```typescript
interface Note {
  id: string;                    // 唯一标识
  title: string;                 // 标题
  blocks: Block[];               // 内容块列表
  parentId: string | null;       // 父页面 ID
  tags: string[];                // 标签
  isFavorite: boolean;           // 是否收藏
  isPinned: boolean;             // 是否置顶
  createdAt: number;             // 创建时间
  updatedAt: number;             // 更新时间
  attachments: Attachment[];     // 附件列表
}
```

### Block（内容块）
```typescript
interface Block {
  id: string;                    // 块ID
  type: 'text' | 'page';         // 块类型
  content?: string;              // 文本内容（text类型）
  pageId?: string;               // 子页面ID（page类型）
  order: number;                 // 排序顺序
}
```

---

## 🚀 启动项目

### 1. 安装依赖
```bash
cd Make a noteApp
bun install
```

### 2. 启动开发服务器
```bash
bun start
```

### 3. 清除缓存启动
```bash
bun start -- --clear
```

### 4. 使用 Expo Go
- 在手机上安装 Expo Go
- 扫描终端显示的二维码

---

## 🎯 下一步开发计划

### 笔记模块（待完成）
- [ ] 富文本编辑器集成
- [ ] 图片插入和编辑
- [ ] 附件管理
- [ ] 标签系统完善
- [ ] 导出功能
- [ ] 斜杠命令（/command）
- [ ] 双向链接

### 任务模块（待开发）
- [ ] 任务列表页
- [ ] 任务详情页
- [ ] 优先级设置
- [ ] 截止日期
- [ ] 子任务
- [ ] 提醒通知
- [ ] 任务导航器
- [ ] 任务状态管理

### 记账模块（待开发）
- [ ] 账户管理页面
- [ ] 收支记录页面
- [ ] 统计图表页面
- [ ] 分类管理
- [ ] 记账导航器
- [ ] 记账状态管理

### 通用功能（待开发）
- [ ] 设置页面
- [ ] 深色/浅色模式切换
- [ ] 数据备份/恢复UI
- [ ] 全局搜索功能
- [ ] 标签管理系统
- [ ] 分类管理系统

---

## 📖 开发规范

### 命名规范
- 组件文件：PascalCase（如 `NoteDetailScreen.tsx`）
- 工具函数：camelCase（如 `formatDate.ts`）
- 常量：UPPER_SNAKE_CASE（如 `COLORS`）
- 类型定义：PascalCase（如 `Note`）

### 文件组织
- 每个功能模块独立目录
- 模块内按职责分层（screens、components、store、types）
- 全局通用资源放在 src 根目录
- 服务层统一管理外部依赖

### 代码规范
- 使用 TypeScript 严格模式
- 所有组件添加类型注解
- 添加必要的注释
- 保持代码简洁
- 优先使用服务层而非直接调用第三方库

### 导入规范
- 模块内导入使用相对路径
- 跨模块导入使用绝对路径（从 src 开始）
- 统一使用 index.ts 导出

---

## 🏗️ 架构优势

### 1. 模块化
- 每个业务模块独立，便于维护和扩展
- 模块间解耦，减少相互影响
- 新增功能只需添加新模块

### 2. 分层清晰
- UI 层（screens、components）
- 逻辑层（store、hooks）
- 服务层（services）
- 数据层（types）

### 3. 可扩展性
- 导航系统支持多模块
- 服务层易于添加新服务
- 工具函数可复用

### 4. 易测试
- 服务层可独立测试
- Store 可独立测试
- 组件职责单一

---

## 🐛 已知问题

暂无

---

## 📄 更新日志

### v2.0.0 (2026-01-14)
- 🎉 重构整个项目架构
- ✨ 引入模块化设计
- ✨ 添加统一的导航系统
- ✨ 添加服务层
- ✨ 添加工具层和 Hooks
- 🔧 优化代码组织结构

### v1.0.0 (2026-01-13)
- 🎉 初始版本发布
- ✨ 笔记功能基础实现
- 🎨 赛博朋克主题设计

---

## 📄 许可证

MIT License
