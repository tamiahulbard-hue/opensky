<p align="center"><img src="docs/brand/banner.svg" width="960" alt="OpenSkydive · Windows 桌面助手"></p>

# OpenSkydive

面向 Windows 的开源桌面助手，基于 Opensky 进行独立二次开发。通过文字或语音提出要求，在当前应用中定位、标注和操作，随时停止或用键鼠接管。

[开发计划](ROADMAP.md) · [功能与边界](PRODUCT.md) · [最新验收记录](docs/windows-perception.zh-CN.md) · [构建说明](CONTRIBUTING.md) · [安全与隐私](SECURITY.md)

## 当前状态

当前为未签名内部测试版本，基线版本号 0.9.14。主要验证环境为 Windows 11 x64。Windows 10、ARM64、异构多屏和 GPU 加速仍需验证。本仓库不承诺 macOS 或 Linux 支持。

本分支还没有发布经过正式验收的安装包。开发记录中的测试结果仅适用于标明的环境，不代表全部实机用例通过。不要将上游安装包当成本分支的版本。

## 已实现

| 方向 | 当前能力 |
| --- | --- |
| 中文命令 | 简繁中文快捷命令、连续滚动及有限的同类动作改口 |
| 屏幕定位 | 原生控件匹配、连续指代、本地 OCR 文字标注及旋转坐标修正 |
| 人工接管 | 停止、切窗、锁屏和睡眠保护，拖动时释放鼠标限制 |
| 标注体验 | 长文字换行、边缘布局、200% 缩放和减少动态效果 |
| 本地运行 | 本地语音与视觉服务、旧款 x64 CPU 兼容程序、线程资源上限 |
| Windows 构建 | 独立应用标识、配置目录、安装包名和手动更新源 |

OCR 当前用于只读标注，不作为点击授权。小字、重名和复杂布局仍会漏识别。完整窗口流程的原生尺寸与启动焦点验收尚未通过，八小时连续稳定性也尚未验收。

## 界面预览

<img src="docs/screenshots/openskydive-welcome.jpg" width="720" alt="OpenSkydive 蓝白 Windows 欢迎界面">

新图标采用定位框与指针。命令栏、设置和独立审批窗口统一使用蓝白主题。更多说明见[品牌与界面记录](docs/branding.zh-CN.md)。

## 从源码运行

准备 Node.js 24、npm、Git、Visual Studio 2022 C++ Build Tools、Windows SDK 和 CMake。先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，确认源码可信后运行。

```powershell
node scripts/check-lockfile.js
npm ci --ignore-scripts
npm run servers
npm start
```

首次使用可以先选择稍后连接，只用内置命令体验。输入 `label Hello` 或 `open downloads`。模型连接、麦克风和画面共享由你单独选择。

## 构建与验证

```powershell
npm run check
npm run smoke:overlay
npm run bench:windows:ocr
npm run check:windows:binaries
npm run pack:windows
npm run verify:windows
```

内部构建输出位于 `dist/windows-fork`，含 EXE 安装包与 ZIP。它们不自动上传到 GitHub，也没有代码签名。核对校验值，并在隔离测试环境中检查安装、升级和卸载。

## 文档

- [Windows 开发任务书](docs/windows-taskbook.zh-CN.md)
- [逐项验收与未完成工作](docs/windows-acceptance.zh-CN.md)
- [屏幕定位、指针与兼容改进](docs/windows-perception.zh-CN.md)
- [本地模型](docs/local.md)、[内置命令](docs/commands.md)、[语言说明](docs/languages/README.md)
- [设计规范](DESIGN.md)、[界面原型](design/prototype.html)

## 反馈与贡献

请在[本仓库 Issues](https://github.com/tamiahulbard-hue/opensky/issues)提交可复现的问题，注明系统构建号、缩放比例、预期与实际结果。使用示例数据，不上传密钥、真实录音或私人截图。

本项目独立维护。上游作者不负责本分支的发布、支持和二次开发。原项目及依赖归属见 [UPSTREAM.md](UPSTREAM.md)，许可见 [LICENSE](LICENSE)。
