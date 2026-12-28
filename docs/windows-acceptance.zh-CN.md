# Windows 分支开发与验收记录

软件已更名为 OpenSkydive，新的标识、界面和整理范围见[品牌记录](branding.zh-CN.md)。下文历史包名和测试数据保留原样。

屏幕定位、指针与 CPU 兼容的最新改动及新包校验值见[本轮开发记录](windows-perception.zh-CN.md)。下方首包数据保留作历史记录。

本表对应[任务书](windows-taskbook.zh-CN.md)的 32 项计划。当前处于开发验证阶段，基线为 1740d9e，沿用软件版本 0.9.14。真机验证环境为 Windows 11 x64 22631 和 Node.js 24.14.0。尚未完成跨设备独立复核，不能据此签收 1.0。

## 验证范围

| 编号 | 已有证据 | 未满足的验收条件 |
| --- | --- | --- |
| W01 | [合成基线](desktop-benchmarks.md#windows-baseline)覆盖 A～D，记录主机和模拟桌面 | 参考机冻结，真实端到端样本 |
| W02 | `npm run --silent bench:windows -- --trace` 给出每次请求的单调时钟和虚拟时钟 | 真机唤出、编码、人工审批耗时及流量 |
| W03 | [窗口内回读](../scripts/window-readback.js)对比两窗口收到的中文、表情、换行及点击次数 | 原生 SendInput、真实输入法、Office 与 WPS |
| W04 | [Windows 手动接管测试](../test/windows-handover.test.js)覆盖负坐标、四档缩放、切屏和移除 | 实体异构多屏、热插拔 |
| W05 | 停止后旧请求不能重输文字或索取画面。逐字符检查窗口、用户按键和停止信号 | 原生输入与系统调度竞态 |
| W06 | 模拟睡眠、锁屏、唤醒、解锁与新请求。回归[登录启动](../test/login.test.js)及快捷键 | 冷暖启动分布、真实睡眠、托盘与异常退出 |
| V01 | [100 条标注样本](../scripts/chinese-cases.js)含 90 条有语句样本和 10 条噪声样本 | 合成波形用来测试断句，不能代表自然人语音 |
| V02 | [断句基准](../scripts/chinese-bench.js)对比开启和关闭预览，统计误触发、截断与静音时间 | 冷暖模型及音频到窗口动作的延迟 |
| V03 | [整句测试](../test/chinese-commands.test.js)覆盖简繁体、输入原文、停词、续滚、组合句及过期方向 | 需进一步实测各连接转写差异 |
| V04 | 同句只接受已知、同类动作改口。已有[中断测试](../test/early-transcription.test.js)覆盖迟到转写 | 自由改口、已完成进度说明与恢复联调 |
| V05 | [实时连接](../test/realtime.test.js)、[Gemini](../test/gemini.test.js)模拟断开与停止，新请求不能使用已关闭连接 | 在线重连和费用未测 |
| V06 | 保留 Whisper。对本地静音算法进行键盘峰值回归 | 其他引擎同机 A/B、资源和许可评估 |
| S01 | 沿用当前捕获路径，不增加采集权限 | WGC、DXGI、Electron 真实采集对照 |
| S02 | 实时空闲请求限一张，旧帧不得覆盖新请求。OCR 最多一张处理、两张排队 | 持续采集帧龄、动态采样和上传速率 |
| S03 | [控件保护](../test/control-guard.test.js)、[Windows 控件](../test/windows-controls.test.js)及指代测试 | 实际软件增量变化及遮挡矩阵 |
| S04 | Windows OCR 处理 72 张合成图，另测同名的模拟控件。仅用于评估 | 真实 UIA 同屏对照及繁体专用模型 |
| S05 | [动作结果](../test/action-outcomes.test.js)、[放大](../test/zoom.test.js)回归与桌面基准 | 真实页面慢加载、滚动方向与跨应用核验 |
| A01 | 复用主进程 epoch、请求、审批与 Guard，新增两条临时指代 | 完整的已核验步骤记录、所有连接共享的状态迁移测试 |
| A02 | [指代回归](../test/windows-point.test.js)验证重名、替换、过期、旁边和上一个 | 多行关系与开放语义未支持 |
| A03 | 延续单批最多八步、目标核验和拒绝重放机制 | 多连接逐步预期和慢页面横测 |
| A04 | 合成 A～D 和停止后旧回调测试。新输入不会接续已结束的动作 | 人工完成部分任务后跨应用恢复验收 |
| A05 | 下表列出连接路径和当前证据 | 同样本在线多轮计费与延迟 |
| U01 | 沿用[原流程](../design/FLOWS.md)和独立审批窗，新增三语指代提示 | 状态对照截图和完整可访问性走查 |
| U02 | 焦点交接、阻止已识别输入原文出现在预览及完成消息 | 波形与流式进度、等页面和等模型状态细分 |
| U03 | 用户拖动时解除指针限制且不拉回原位 | 加减速曲线、速度选项和独立指针的实机避让 |
| U04 | 原生定位后每 650 毫秒复核标注，失效清除，最长七秒 | 不同背景与缩放下的框线和箭头视觉验收 |
| U05 | 练习窗口键盘回归和语言测试 | 全流程界面回归、读屏、对比度及 60 Hz 采样 |
| R01 | 保留 CPU 构建 | 同机 CUDA、Vulkan、内存、显存和能耗 |
| R02 | 保留[本地服务器保护](../test/whisper.test.js)，错误不改用云端 | 显存不足与不匹配驱动实测 |
| R03 | [稳定性脚本](../scripts/windows-soak.js)交替执行模拟命令、锁屏、断网及空闲，记录测试进程句柄和队列 | 连续八小时完整应用真机资源趋势 |
| R04 | [专用构建配置](../scripts/windows-build.js)、[目录与更新测试](../test/windows-fork.test.js)、[成品比对](../scripts/windows-artifacts.js) | 安装、升级、卸载、回退和中断演练 |
| R05 | 已生成并解包核对两份内部测试包，记录依赖、来源和限制 | 发布前许可复核和独立签收 |

## 数据与复现

- `npm run --silent cases:windows` 导出[520 条用例](../scripts/windows-cases.js)，包括 100 条中文语音及其他十类共 420 条。每条都带条件、动作、预期、禁止行为和取证字段。初始状态一律为待核验。模拟测试的重复轮次不计入独立用例。
- `npm run bench:desktop` 通过 20/20。Windows 模拟基准按八种路径分别预热五次、运行三组各 30 次，共 720/720，预热无失败。练习窗口通过 Tab、Shift+Tab、跳过和焦点返回。完整应用的 `npm run smoke` 在设置页等待焦点超时，自动审批因可能访问在线服务或凭据拒绝重试，未计为通过。

- `npm run bench:chinese` 使用 16 kHz 合成包络和固定转写。键盘噪声导致 30 条超过测试等待窗口。限制瞬时峰值对静音判定的影响后，两种预览设置各 100/100，误启动和截断均为零。90 条语句的虚拟静音时间中位数和 P95 均为 1200 毫秒。该分布包含长句，不能用于判定语音短令延迟达标。
- `npm run bench:ocr` 用 Windows 自带简体识别器、微软雅黑 UI、浅色和深色背景，对[12 个固定标签](../scripts/windows-ocr.json)进行完整字符串匹配，忽略空白。生成图在 `coverage/synthetic-ocr`。12、20、32 像素字号分别命中 0/24、10/24、18/24。模拟控件匹配 12/12。两项的输入不同，不据此推断真实 UIA 准确率。OCR 不用于授权操作。
- `npm run smoke:readback` 只派发到临时 Chromium 窗口，不用全局键鼠。窗口收到一次点击、一次滚轮，中文和换行一致，未触发发送。取消与切窗后第二个窗口为空。
- `npm run bench:soak -- --quick` 验证脚本。去掉 `--quick` 后每 30 秒运行一轮，八小时后退出。检查首尾时间、样本数和相邻间隔，时间跨度不能代替运行覆盖率。指标来自模拟主进程，不能代表整个 Electron。输出留在本机。
- 保存上条命令的纯 JSON 行输出后，用 `node scripts/windows-soak-report.js <样本文件>` 汇总。覆盖判定要求有结束记录、至少八小时、至少 960 轮且间隔都不超过 45 秒。队列和子进程残留单独判定。Windows 另查本进程的系统句柄数。首轮采样最大间隔 1,327,041 毫秒，已作废并重新开始。短测 10 轮成功，未计作八小时验收。

## 连接与停止行为

| 路径 | 当前行为 | 证据 |
| --- | --- | --- |
| 内置命令 | 完整短句在本地执行，指代只做标注 | 模拟驱动、窗口内回读 |
| 本地视觉 | 使用已选服务器，断开不重发旧动作 | 本地视觉替身、断网模拟 |
| 常规模型 | 每个请求独立观察并受审批保护 | 模拟服务，在线费用未知 |
| 实时连接 | 旧帧和旧连接不能重新取得使用权 | 模拟媒体与连接，未开启麦克风或真实共享 |

正常请求依次进入接收、观察、审批或执行、结果核验、完成或暂停。停止使当前任务失效，清空输入、标注上下文和采集等待项。锁屏和睡眠分别阻止新输入，二者解除后仍须用户重新发起。取消不会撤销已派发的操作。

## Windows x64 内部测试包

本次沿用 0.9.14 版本号，用于验证 Windows 分支。新增简繁中文整句命令、连续指代标注、锁屏和睡眠中断保护、拖动接管、过期画面清理。用户数据和 Chromium 会话保存在 `%APPDATA%\OpenskyWindows`。安装目录名为 `opensky-windows`，缓存名为 `opensky-windows-updater`，手动升级只指向本分支仓库。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| OpenskyWindows-0.9.14-win-x64-Setup.exe | 187231418 | `993d967435c0c66b4ef3c69f9b075b651fcc0955c0757b830b935b65441ac787` |
| OpenskyWindows-0.9.14-win-x64.zip | 223642595 | `a479e0c36be2c97fc73385fe619a3c7448354ca7e57056a0e205e8ffe786ced1` |

1. 使用 Node.js 24.14、Visual Studio 2022 Build Tools、MSVC 14.44、SDK 22621 和 CMake 3.31.6。先执行 `node scripts/check-lockfile.js` 和 `npm ci --ignore-scripts`。本机在独立目录从缓存重装了 270 个包。依赖审计没有报告漏洞，270 项签名核验通过。全量 `npm run check` 通过 1715 项，失败 0 项，跳过 7 项。
2. 关闭签名凭据与发布，运行 `npm run pack:windows`。构建工具下载曾中断，本次从本地缓存读取 Electron 45.7.0 x64，SHA-256 与 Electron 依赖提供的记录一致。图标、版本编辑、NSIS、7-Zip 工具均按 electron-builder 26.18.1 的固定校验值核对。NSIS 使用同一工具包中的原生编译器，避免命令包装脚本破坏引号。
3. 在本机可信的构建目录运行 `npm run verify:windows`，不执行安装器。校验安装器 SHA-512、大小、版本、更新来源与缓存名，分别提取安装器内的应用和 ZIP，逐文件比对 87 项，复核代码、资源、程序架构和语音模型。两份 SHA-256 与上表一致。安装器还含安装逻辑，解出应用不能验证安装行为。重建时间等因素会改变输出文件的哈希值。

### 组件与许可记录

- 主程序及两个原生服务随包提供 MIT 许可。[语音服务](../scripts/whisper.js)使用 whisper.cpp 提交 `96ec4d9`，[视觉服务](../scripts/llama.js)使用 llama.cpp 提交 `7b923e6`，视觉模型权重不在包内。Windows 控件辅助程序从[仓库源码](../app/controls/windows-helper.cs)构建。
- [Whisper 原始权重许可](https://github.com/openai/whisper#license)为 MIT。[量化权重来源](https://huggingface.co/ggerganov/whisper.cpp/tree/5359861c739e955e79d9a303bcbc70fb988958b1)中的 `ggml-base-q5_1.bin` 实测 SHA-256 为 `422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898`。外发前需复核权重和第三方数据的归属与许可通知。
- Electron 和 Chromium 许可见包内 `LICENSE.electron.txt` 与 `LICENSES.chromium.html`。从应用归档中读取 22 个 npm 依赖清单，16 个标注 MIT，另有 argparse 2.0.1（Python-2.0）、comlink 4.4.2（Apache-2.0）、graceful-fs 4.2.12 和 sax 1.6.1（BlueOak-1.0.0）、semver 7.8.6（ISC）、tesseract-wasm 0.11.0（BSD-2-Clause）。完整版本见[依赖锁定文件](../package-lock.json)。

## 回退与交付限制

使用 `npm run pack:windows`，输出目录为 `dist/windows-fork`。本分支仅提示手动升级。保留旧版本及其独立配置备份，退出应用后用临时配置先验证旧版能启动，再考虑切换。禁止复用上游密钥或重放旧任务。未执行安装、卸载、签名或外发。不得将此记录作为 520 条独立实机用例或正式发布签收。
