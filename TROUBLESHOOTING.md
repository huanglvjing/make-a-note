# Expo 连接问题排查指南

## 🔍 当前问题分析

从你的终端输出可以看到：
- ✅ 隧道已连接：`Tunnel connected. Tunnel ready.`
- ⚠️ 端口从 8081 切换到了 8082（因为 8081 被占用）
- 📱 连接地址：`exp://4yfi4-y-huanglvjing-8082.exp.direct`

## 🛠️ 解决方案（按顺序尝试）

### 方案 1: 重新扫描二维码（最简单）
1. **完全关闭 Expo Go 应用**（不要只是切到后台）
2. **重新打开 Expo Go**
3. **重新扫描终端中显示的二维码**（确保是最新的）
4. 如果还是不行，继续下一步

### 方案 2: 清除 Expo Go 缓存
1. **Android**: 
   - 设置 → 应用 → Expo Go → 存储 → 清除缓存
   - 或者：设置 → 应用 → Expo Go → 强制停止 → 清除数据
2. **iOS**: 
   - 卸载并重新安装 Expo Go
3. 重新扫描二维码

### 方案 3: 手动输入连接地址
1. 打开 Expo Go
2. 点击 "Enter URL manually" 或 "手动输入"
3. 输入：`exp://4yfi4-y-huanglvjing-8082.exp.direct`
4. 点击连接

### 方案 4: 重启开发服务器（清除端口占用）
1. 在终端按 `Ctrl+C` 停止当前服务器
2. 检查并关闭占用 8081 端口的进程：
   ```powershell
   # 查找占用 8081 端口的进程
   netstat -ano | findstr :8081
   # 然后使用任务管理器结束该进程，或使用：
   taskkill /PID <进程ID> /F
   ```
3. 重新启动（使用标准端口）：
   ```bash
   bun start -- --tunnel --clear
   ```

### 方案 5: 尝试 LAN 模式（如果手机和电脑在同一 WiFi）
1. 停止当前服务器（`Ctrl+C`）
2. 启动 LAN 模式：
   ```bash
   bun start -- --lan --clear
   ```
3. 确保手机和电脑连接在**同一个 WiFi 网络**
4. 扫描新的二维码

### 方案 6: 检查网络和防火墙
1. **检查防火墙**：
   - Windows 防火墙可能阻止了连接
   - 允许 Node.js 和 Expo 通过防火墙
2. **检查网络**：
   - 确保手机和电脑都能正常访问互联网
   - 如果使用 VPN，尝试关闭 VPN
   - 如果使用公司/学校网络，可能有网络限制

### 方案 7: 使用 Expo Dev Tools
1. 在终端按 `m` 打开开发菜单
2. 选择 "Open project in Expo Dev Tools"
3. 在浏览器中打开后，使用浏览器中的二维码（有时更稳定）

## 🎯 推荐操作流程

**立即尝试（按顺序）：**

1. ✅ **完全关闭并重新打开 Expo Go** → 重新扫描二维码
2. ✅ **如果不行，手动输入地址**：`exp://4yfi4-y-huanglvjing-8082.exp.direct`
3. ✅ **如果还不行，清除 Expo Go 缓存** → 重新扫描
4. ✅ **最后，重启开发服务器并释放 8081 端口**

## 📝 预防措施

为了避免以后出现类似问题：

1. **使用固定端口**：
   ```bash
   # 在启动前先检查并关闭占用端口的进程
   bun start -- --tunnel --clear --port 8081
   ```

2. **定期清除缓存**：
   ```bash
   bun start -- --tunnel --clear
   ```

3. **保持 Expo Go 更新到最新版本**

## 🔗 有用的命令

```bash
# 标准启动（隧道模式）
bun start -- --tunnel

# 清除缓存启动
bun start -- --tunnel --clear

# LAN 模式（同一 WiFi）
bun start -- --lan --clear

# 查看帮助
bun start -- --help
```

## ❓ 如果以上都不行

1. 检查 Expo CLI 版本：`npx expo --version`
2. 更新 Expo：`bun add -d expo@latest`
3. 检查 `@expo/ngrok` 是否正确安装（隧道模式需要）
4. 查看终端是否有错误信息
5. 尝试在另一台设备上测试
