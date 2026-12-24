# CloudBerth for Linux

Linux x64 版本与 macOS、Windows 统一维护在 `main` 分支（应用名称仍为 CloudBerth），提供 **AppImage**（便携单文件，支持应用内更新）和 **`.deb`**（Debian / Ubuntu 安装包）两种格式。

## 运行与安装说明

- **AppImage（推荐，支持应用内更新）**：
  ```sh
  chmod +x CloudBerth-*-linux-x86_64.AppImage
  ./CloudBerth-*-linux-x86_64.AppImage
  ```
  将 AppImage 放在当前用户可写的目录中即可支持软件内自动下载校验与原子替换更新。
  - Ubuntu 22.04 / 24.04 若提示缺少 FUSE2，可安装 `libfuse2`（Ubuntu 24.04 为 `libfuse2t64`），或使用 `--appimage-extract-and-run` 运行。
  - Ubuntu 24.04 若受 AppArmor 非特权用户命名空间限制导致 Electron 沙盒启动报错，建议优先安装 `.deb` 包，或为该 AppImage 配置 AppArmor profile（不建议长期使用 `--no-sandbox`）。
- **`.deb`（Debian / Ubuntu）**：
  ```sh
  sudo apt install ./CloudBerth-*-linux-amd64.deb
  ```
  通过 `.deb` 安装在 `/opt` 的版本不走应用内覆盖替换，升级时下载新版 `.deb` 覆盖安装即可，本地配置与登录会话位于 `~/.config/CloudBerth`，不会丢失。

## 显示协议与全屏

- Electron 45 默认自动适配 Wayland 与 X11；如在个别 Wayland 合成器下遇到鼠标锁定（Pointer Lock）或窗口行为异常，可尝试加参数 `--ozone-platform=x11` 回退到 XWayland。
- Linux 使用标准原生全屏（`setFullScreen`）而非 kiosk 锁定，保证 ESC 留在游戏内、同时避免在 GNOME / KDE / 平铺式窗口管理器下出现焦点异常。

## 默认快捷键

- 全屏：`Alt + Shift + F`
- 返回游戏库：`Alt + Shift + H`
- 退出：`Alt + Q`

三项均支持在「设置 → 快捷键」双击录入和恢复默认。

## 在 Linux 编译与测试

需要 Node.js 22.12+、npm 与 Linux x64（无头环境运行 GUI 测试需 `xvfb` 与 `openbox`）：

```sh
npm ci
npm run check
npm run test:updates
xvfb-run -a npm run test:updates-ui
xvfb-run -a npm run test:launcher
xvfb-run -a npm run test:close
xvfb-run -a npm run test:runtime
npm run test:linux
npm run dist:linux -- --config.directories.output=dist/linux
node tools/verify-linux.js
```

产物位于 `dist/linux/`，包含 `CloudBerth-<版本>-linux-x86_64.AppImage`、`CloudBerth-<版本>-linux-amd64.deb` 和 `SHA256SUMS-linux.txt`。

也可以在 GitHub Actions 手动运行 `Linux x64 build` 工作流（选择 `main` 分支）在云端 `ubuntu-latest` 环境自动完成全套测试与打包。
