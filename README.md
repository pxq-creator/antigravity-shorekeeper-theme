<div align="center">

# ✦ Antigravity × 鸣潮 · 黑海岸守岸人 (v4.2)

**Zero `app.asar` Patch · 原生插件 + 60fps 冷启动开机动画 + 18 层拆关节液态玻璃壁纸 + 终末星域脉冲 + 零 CSP 音频语音台 + 双形态软萌 Q 版桌宠**

[![Release](https://img.shields.io/badge/Release-v4.2.0-7ef0ff?style=for-the-badge)](../../releases/latest)
[![Platform](https://img.shields.io/badge/Windows-10%20%2F%2011-0ea5e9?style=for-the-badge&logo=windows)](../../releases/latest)
[![Zero Patch](https://img.shields.io/badge/app.asar-Zero%20Modification-22c55e?style=for-the-badge)](#-核心特性)
[![License](https://img.shields.io/badge/Code%20License-MIT-ebd29b?style=for-the-badge)](LICENSE)

</div>

> [!IMPORTANT]
> **普通用户直接下载即用**：本 Git 仓库为**轻量纯源码仓**（不含编译后的 EXE 与音视频资源包）。  
> 如需一键安装使用，请前往右侧 **[Releases 页面](../../releases/latest)** 下载 **`Antigravity-Shorekeeper-v4.2.0-Windows-Full.zip`**，解压后双击 **`一键安装-黑海岸守岸人.bat`** 即可 30 秒开箱即用！

---

## ✨ 实机效果预览

| 5 秒 60fps「欢迎回家，漂泊者。」冷启动开场 | `.agy-shell` 真液态玻璃 + 18 层拆关节动态壁纸 |
| :---: | :---: |
| ![冷启动开场动画](docs/previews/01_cold_boot_intro.jpg) | ![液态玻璃壁纸](docs/previews/02_liquid_glass_ide.jpg) |

| 顶层「终末星域 · 协星调律」全屏共鸣脉冲 | AI 思考联动：Q 版守岸人掏小黑手机打 `?` |
| :---: | :---: |
| ![终末星域共鸣脉冲](docs/previews/03_stellarealm_pulse.jpg) | ![Q版桌宠AI思考联动](docs/previews/04_chibi_pet_ai_thinking.jpg) |

<details>
<summary>🐾 展开查看 Q 版软萌桌宠 4 套表情与 6 关节拆分 QA 图</summary>

![Q版桌宠透明抠图与拆关节质检](docs/previews/05_chibi_pet_sprites.jpg)

</details>

---

## 🚀 核心特性

1. **零修改安装包（Zero `app.asar` Patch · 100% 无损可还原）**
   - 完全不篡改 `Antigravity.exe` 或 `app.asar`，官方自动更新绝不炸裂；随时双击 `一键无损卸载.bat` 即可恢复原貌。
2. **原生 Windows WebView2 冷启动开场动画 (`ShorekeeperLauncher.exe`)**
   - 启动 Antigravity 前无缝弹出 60fps 守岸人开场视频 + D 大调高昂交响混音原声 **「欢迎回家，漂泊者。」**，支持读取 `window_state.json` 精准贴合上次窗口坐标，零白屏过渡。
3. **18 层拆关节 2D 动态壁纸 + `.agy-shell` 液态玻璃主题**
   - 内置 3 套可热切换壁纸预设（IDE 留白版 / 泰缇斯星环版 / 对称主视觉），支持呼吸、发丝与头纱飘动、鼠标视差追踪与蓝蝶粒子，同时兼顾写代码时的护眼可读性。
4. **顶层滤色「终末星域」共鸣脉冲 VFX**
   - 采用独立顶层 `mix-blend-mode: screen` 特效画布（闲置自动隐藏零开销），发送指令或点击触发时绽放星系冲击波、八芒星仪法阵、64 频谱琴键、横幅星芒与 20 只螺旋星蝶。
5. **零 CSP 违规黑海岸音律台（3 轨无损平衡 BGM + 12 条 AI 联动语音）**
   - 通过 CDP 分片传输 + Web Audio `decodeAudioData` 内存直出，在严格 Electron CSP 下零报错运行；
   - 支持 **3 轨 `-16 LUFS` 响度平衡循环曲目**（《泰缇斯之底》人声 / 《漂泊的终点》钢琴 / 黑海岸 4 分钟夜海独白）与 **12 条守岸人语音**（AI 接单 / 回复显现 / 脉冲誓言 / 闲暇轻语 + 语音播放自动压低 BGM + 底部星辉字幕）。
6. **双形态软萌贴纸风 Q 版守岸人桌宠**
   - **Windows 全桌面透明置顶版 (`ShorekeeperPet.exe`)**：原生 Win32 `UpdateLayeredWindow` 逐像素透明无白边，60fps 6 关节物理（头纱飘动、自然眨眼、眼神跟随鼠标、摸头 Q 弹蹦跳与星蝶粒子、双击掏小黑手机打 `?`、拎起拖曳惯性歪斜与踢腿、任务栏磁吸与自主漫步、右键菜单 & 托盘图标）。
   - **Antigravity 客户端内嵌版**：直接驻留在客户端右下角，并与桌面独立版通过 `pet-state.json` 实时共享 AI 状态——AI 思考时掏出小黑手机歪头打 `?`，AI 回复完成时弯眼开心小跳！

---

## 📦 30 秒快速安装（Windows 10 / 11）

### 前置条件
- 已安装 **Google Antigravity**（Windows 桌面版）
- 已安装 **Node.js v18+**（用于运行主题插件后台守护进程，官网：[nodejs.org](https://nodejs.org/)）

### 安装步骤
1. 前往 **[GitHub Releases](../../releases/latest)** 下载 **`Antigravity-Shorekeeper-v4.2.0-Windows-Full.zip`**。
2. 解压到一个固定目录（例如 `D:\Tools\Antigravity-Shorekeeper`，**安装后请勿删除或移动该目录**）。
3. 双击运行 **`一键安装-黑海岸守岸人.bat`**（或在 PowerShell 运行 `.\install.ps1`）。
4. 完全退出当前正在运行的 Antigravity，然后双击桌面新建的两个图标即可体验：
   - **`Antigravity · 黑海岸守岸人`**：启动带 5 秒开机动画 + `v4.2` 全套主题与音频联动的 Antigravity。
   - **`守岸人 · Q版桌宠`**：独立召唤 Windows 全桌面透明置顶 Q 版守岸人。

### 无损卸载
- 双击目录中的 **`一键无损卸载.bat`**（或运行 `.\uninstall.ps1`），即可移除插件与桌面快捷方式，直接打开原版 Antigravity 恢复 100% 官方界面。

---

## ⌨️ 常用快捷键与交互

| 快捷键 / 操作 | 功能说明 |
| :--- | :--- |
| `Alt + Shift + S`（或点击右下角 `✦`） | 打开 / 收起黑海岸悬浮控制台（切换壁纸、BGM、音量、桌宠） |
| `Alt + Shift + V` | 随机触发一条守岸人轻语语音 + 星辉字幕 |
| **单击 Q 版守岸人** | 摸头 Q 弹蹦跳 + 蓝蝶粒子 + 随机播放守岸人语音与星辉气泡 |
| **双击 Q 版守岸人** | 切换「掏出小黑手机打 `?`」思考姿态 |
| **拖拽 Q 版守岸人** | 拎起跟随移动（带速度惯性歪斜 + 踢腿物理），贴近任务栏自动磁吸 |
| **右键桌面独立版桌宠** | 调整尺寸、开关自动漫步、切换动作姿态、开关语音或退出 |

---

## 🏗️ 仓库架构（开发者参考）

```text
antigravity-shorekeeper-theme/
├── install.ps1 / uninstall.ps1         # 一键安装与无损卸载脚本（含 .bat 双击包装）
├── antigravity-plugin/                 # Google Antigravity 原生插件（v4.2.0）
│   └── shorekeeper-theme/
│       ├── plugin.json                 # 插件清单
│       └── sidecars/shorekeeper_hub/
│           ├── server.mjs              # 原生侧边栏控制面板 + HTTP API
│           ├── daemon-v4.mjs           # CDP 持久化注入 + 零 CSP 音频流桥接 + AI 状态同步
│           └── assets/
│               ├── client-inject-v4.js # 液态玻璃 / 终末星域脉冲 / 音频引擎 / 内嵌 Q 版桌宠
│               └── cutout-puppet.js    # 18 层拆关节骨骼动画渲染器
├── native-launcher/                    # Windows 原生 WebView2 冷启动器（C# .NET 4.8）
│   ├── ShorekeeperLauncher.cs          # 精准坐标对齐 + 无白屏淡入淡出 + CDP 启动参数注入
│   ├── splash-host.html                # 60fps 视频播放与字幕同步宿主
│   └── build.ps1                       # 免 Visual Studio，直接调用系统 csc.exe 编译
├── desktop-pet/                        # Windows 全桌面透明置顶桌宠（C# .NET 4.8）
│   ├── ShorekeeperPet.cs               # Win32 UpdateLayeredWindow 逐像素透明 60fps 物理引擎
│   └── build-pet.ps1                   # 免 VS 一键编译脚本
├── antigravity-client-mod/             # 独立客户端守护进程与快捷方式生成脚本
├── scripts/
│   ├── compose_shorekeeper_boot.py     # Python 程序化 D 大调高昂交响开机音合成器
│   └── verify_v4.mjs                   # 严格 CSP 端到端 Playwright 自动化验收脚本
└── docs/previews/                      # 实机截图预览
```

### 从源码编译（无需安装 Visual Studio）
Windows 10/11 自带 `.NET Framework 4.8` 的 `csc.exe` 编译器，准备好对应资源后可直接编译两个原生程序：
```powershell
.\native-launcher\build.ps1
.\desktop-pet\build-pet.ps1
```

---

## ⚖️ 二创与版权声明

- 本仓库内**原创源代码、着色器/特效逻辑、安装与编译脚本**遵循 **[MIT License](LICENSE)** 开源。
- 本项目为个人非商用二创爱好者作品，不隶属于库洛游戏或 Google。
- 《鸣潮》（Wuthering Waves）角色「守岸人（Shorekeeper）」设定、原声语音及相关音乐旋律版权均归 **库洛游戏（Kuro Games）** 所有，仅供同好学习交流与个人桌面美化使用，严禁用于任何商业用途。
