# OpenSkydive 开发路线

本路线仅描述 Windows 分支。进度以[逐项验收记录](docs/windows-acceptance.zh-CN.md)为准，未验收项目不标为完成，也不预设发布日期。

## 当前重点

1. 屏幕感知与定位，完善中文小字识别、遮挡与控件变化核验，评估 Windows 捕获路径。
2. 界面与指针体验，建立独立品牌，改进状态反馈、缩放、键盘操作、读屏和人工接管。
3. 性能与兼容，优化 CPU 资源、验证 GPU 候选方案，并覆盖 Windows 10/11、多屏和处理器差异。

## 已落地的基础

简繁中文命令、原生控件指代、本地 OCR 只读标注、锁屏与停止保护、拖动接管、重复空闲画面抑制、x64 CPU 兼容程序和独立 Windows 构建。证据与限制见[本轮记录](docs/windows-perception.zh-CN.md)。

## 发布前缺口

完整启动焦点核验、小字 OCR、连续八小时稳定性、安装升级卸载回退、真实输入法、Office/WPS、异构多屏、Windows 10 和 ARM64 等仍需验收。GPU 加速尚未交付。

完整的 32 项工作与验收条件见 [Windows 开发任务书](docs/windows-taskbook.zh-CN.md)。
