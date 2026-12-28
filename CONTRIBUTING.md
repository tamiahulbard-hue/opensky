# 参与 OpenSkydive 开发

本仓库专注 Windows，功能开发与验收按 [ROADMAP.md](ROADMAP.md) 和 [Windows 任务书](docs/windows-taskbook.zh-CN.md)推进。反馈和讨论均在[本仓库](https://github.com/tamiahulbard-hue/opensky/issues)进行。

## 开发环境

使用 Node.js 24 和 npm。原生构建需要 Git、CMake、Visual Studio 2022 C++ Build Tools 与 Windows SDK。依赖安装前运行锁定文件检查，跳过安装钩子。

```powershell
node scripts/check-lockfile.js
npm ci --ignore-scripts
npm run servers
npm start
```

不要运行未经审阅的分支并让其接触个人凭据。用隔离配置和示例数据开发，保留工作区中其他人的修改。

## 修改与验证

先阅读 [AGENTS.md](AGENTS.md)、相关的 [PRODUCT.md](PRODUCT.md) 规则与 [SECURITY.md](SECURITY.md)。界面改动先更新 [DESIGN.md](DESIGN.md) 所规定的原型，再使用现有组件和设计变量实现。

Bug 修复应提供修复前失败、修复后通过的回归测试。提交前审阅全部差异，不移除审批、焦点、取消、范围核验或隔离保护。

```powershell
npm run check
npm run smoke
npm run smoke:overlay
```

界面或原生交互还应核对拒绝、失败、停止和用户接管。完整界面测试若失败，应如实记录。局部测试通过不能替代完整流程验收。

涉及依赖或打包时，执行 `npm run audit:deps`、`npm run pack:windows` 与 `npm run verify:windows`。不带签名凭据构建，不自动发布。

真实键鼠、麦克风、桌面共享、在线或真实模型测试需要事先明确授权。测试截图、录音、个人提示和日志不提交到仓库。

## 提交说明

写清用户可见变化、复现步骤、测试环境、结果、未测试项目，以及数据流、权限、存储或依赖变化。新增界面和数据行为同步更新产品与安全文档。

代码合并、正式发布、签名和仓库权限由维护者决定。原项目来源和版权说明保留在 [UPSTREAM.md](UPSTREAM.md)。
