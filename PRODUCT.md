# OpenSkydive 产品与行为规则

本指南描述独立 Windows 分支。原项目来源见 [UPSTREAM.md](UPSTREAM.md)，实际完成情况以[验收记录](docs/windows-acceptance.zh-CN.md)为准。规则存在不代表所有环境已经验收。

## 产品范围

通过文字或语音请求定位、标注、点击、滚动与输入。保留小型悬浮条、独立审批窗和桌面标注。用户可以停止、切窗或用键鼠接管。

当前主要验证 Windows 11 x64。Windows 10、ARM64、真实多屏、GPU 加速、完整启动焦点和连续稳定性仍有缺口。保留的其他平台代码和原型属于兼容性工程上下文，不提供安装、签名或支持承诺。

## 界面与品牌

应用名称为 OpenSkydive，使用蓝白 Windows 界面、深色文字、蓝色主操作和蓝色焦点边框。图标由定位框和指针组成。引导背景为静态工作区网格，仅在切换步骤时短暂过渡，减少动态效果时立即呈现。

遵循 [DESIGN.md](DESIGN.md)、[流程](design/FLOWS.md)与[组件](design/COMPONENTS.md)。所有界面文字通过翻译层，动态内容按文本呈现。

## 屏幕与定位

仅使用用户选择和授权的画面。原生控件优先，本地 OCR 可以提供唯一完整文字行的只读标注。OCR 不生成点击凭据，画面变化、目标重名、取消或超时会阻止标注。

空闲 Live 画面相同时最多五秒发送一次。每个请求和动作核验仍读取自己的画面。采集、识别和结果队列有界，停止释放等待项。不得扩大范围或静默更换服务。

## 输入、审批与接管

输入前验证整批动作、当前任务、取消信号、焦点和目标。等待后和实际输入前再次检查。目标不明确时停止，不重试点击和输入。

审批独立于悬浮条，包含要执行的动作和对象。模型回复、合成事件或计时器不能批准。付款、删除和其他受保护操作保留强制审核。取消不能撤销已派发动作。

Windows 拖动期间解除借用指针的限制，取消待执行点击。锁屏和睡眠终止当前请求，唤醒后旧任务不恢复。

## 模型与数据

提供已有的在线连接、兼容服务器和本地模型路径。使用前明确选择连接并查看数据目标。失败时不能静默切换服务。

设置、密钥和 Chromium 会话使用独立的 `%APPDATA%\OpenSkydive`。改名不会自动导入 Opensky 或先前 Windows 测试版的配置。密钥保持在主进程，不发送给渲染页、辅助程序或日志。

详细数据流与权限约束见 [SECURITY.md](SECURITY.md)。本地模型见[本地运行说明](docs/local.md)，内置命令见[命令说明](docs/commands.md)。

## 构建与更新

`npm run pack:windows` 构建 Windows x64 内部测试包，输出到 `dist/windows-fork`。应用、安装目录、缓存、包名和更新来源均属于本分支。

当前只提供手动升级入口，检查源为本仓库。仅接受 OpenSkydive 包名，不下载或安装原版资产。当前构建不带签名，也不自动上传或发布。使用 `npm run verify:windows` 核对本地成品。

## 实现必须保留的规则

以下命名规则继承自共享实现，保留其取消、焦点、审批、隔离和数据约束。含其他平台名称的条件仅约束相应兼容代码，不构成分支支持范围。修改相关功能时同步维护对应规则。

| 规则 | 行为约束 |
| --- | --- |
| **RUN-1** | Built-in commands, numbers and workflows are recognized before any AI is asked. They never need one. |
| **RUN-2** | An AI can ask for 1 to 8 steps at a time. All of them are checked before the first one runs. If one is wrong, none of them run. Each step must say what it does, even if it has no lasting effect. An unknown or missing effect stops the whole group. Except in a live conversation, the AI may send a corrected group once. A click needs a picture from after the last change. If a group has a click that comes too early for that, the steps before it run, and the AI looks again before it decides about the rest. If an AI sends several groups at once, only the first one runs. It has to look at the new picture before it sends the others again. |
| **RUN-3** | Only one task controls the desktop at a time. |
| **RUN-4** | What’s on the screen, and what an AI says, is never treated as an instruction from you. |
| **RUN-5** | With an API key or your own server, OpenSkydive pauses after 20 rounds with the AI, so it can’t go on forever. If the AI wants the same clicks or words a sixth time in one request, OpenSkydive stops and says that it can’t tell if the task is finished. Two things can come 12 times in a row: a click on one button, for example to go a year ahead in a calendar, and the same value typed into one cell after another. The private AI takes one step at a time. With that one, OpenSkydive stops when it wants to repeat the last click or text, presses the same key or scrolls the same way for the sixth time in a row, or goes back and forth between the same two steps. |
| **RUN-6** | When it isn’t listening, OpenSkydive closes the connection to the AI 90 seconds after your last request. |
| **SETUP-1** | Setup can always be finished. Every “no”, “not now” and failure has a way on. |
| **SETUP-2** | Nothing is downloaded, installed or sent until someone presses the button for it. |
| **SETUP-3** | Closing the window keeps what’s done. Opening OpenSkydive again returns to the same step. |
| **SETUP-4** | While you try your voice, nothing reaches an AI, and nothing you say is acted on outside the setup window. Closing setup, leaving this step or pressing Stop cancels the trial even while Whisper starts or transcribes a clip. |
| **SETUP-5** | Practice uses the real bar and the real questions. The bar announces the instructions. Tab reaches the practice panel and Shift+Tab from the command field reaches **Skip** directly, even while the first card loads. Leaving the panel cancels a pending jump. A late first card cannot replace a newer one. No request is required to continue. |
| **SETUP-6** | Someone who updates keeps their AI, keys and settings. They can open setup again under **Settings → More → Set up again**. |
| **AI-1** | The AI you have stays connected until the new one works. If you set `OPENROUTER_API_KEY`, **Switch AI** lets you return to OpenRouter without pasting the key. It checks the key only when you choose that row. |
| **AI-2** | A key is checked before it’s saved, with one small request that carries no voice, screen or request of yours. Only the latest choice can replace the current connection, after a successful response (HTTP 2xx). A late check can’t undo a newer choice or changes you made in Settings. |
| **AI-3** | A key is only ever sent to the company it belongs to. A server’s key belongs to one address and isn’t sent to another. |
| **AI-4** | Keys are encrypted by your system. If it can’t do that, OpenSkydive doesn’t save the key. |
| **AI-5** | OpenSkydive never switches to another AI by itself, and a failed ChatGPT request never turns into API charges. |
| **AI-6** | Switching AI turns off **Share button names**, changes **Never** ask back to **Only when it matters**, and doesn’t carry over permission to listen when the bar opens. |
| **AI-7** | A broken entry in ChatGPT’s list doesn’t hide the other models. On your own server, neither does one that refuses your key, unless all the models OpenSkydive tests refuse it. When you change ChatGPT models in Settings, OpenSkydive checks that your account offers the new model for pictures. If the check fails, you keep the current model. For loopback, private IP and `.local` addresses, browsing the list makes no model requests. **Continue** in setup and a new selection in **More models** check just the chosen model. For other addresses, OpenSkydive checks up to four models while fetching the list. Checks use a tiny test picture, never your screen. Setup disables listed models that fail the picture test. If the server doesn’t support listing models, you can enter a name. That model must return a usable answer. If it answers but vision is uncertain, OpenSkydive warns you before you choose it. A refused key or network failure still needs to be resolved first. |
| **AI-8** | HTTP works only for loopback addresses, private network IP addresses and device names such as `studio.local`. OpenSkydive warns before using unencrypted HTTP on the network. Other hostnames require HTTPS even if they resolve to private addresses. |
| **AI-9** | You can continue setup or press **Cancel** while the local model downloads or is checked. **Resume** keeps the bytes already downloaded. If the connection drops, the download carries on by itself where it was. It stops and says so when nothing more arrives after four more tries within a minute or so, or right away if nothing arrived at all. If a download exceeds the expected size, OpenSkydive discards the partial file and starts from the beginning next time. Only completed files reduce the space required. OpenSkydive checks each file against a built-in fingerprint before use and deletes a file that doesn’t match. If you press **Stop** while the model starts, OpenSkydive discards the pending request. |
| **AI-10** | ChatGPT signs in through OpenAI’s own program, Codex. OpenSkydive starts it read-only, so it can’t change files. If you use Codex yourself, OpenSkydive shares its sign-in and nothing else that can act: your own servers, plugins, skills and hooks stay off here, so the AI only has OpenSkydive’s desktop tool. The speed is the one you choose in OpenSkydive, even if Codex is set to Fast. If Codex can’t say which servers you have, OpenSkydive doesn’t connect. On a Mac, an npm installation of Codex can use Node from Homebrew when OpenSkydive starts from Finder. If Node is missing, OpenSkydive looks for another installation or offers setup. Replies and desktop requests must belong to the active turn, even when they arrive together with its start confirmation. |
| **AI-11** | Downloads and cloud connections work behind an antivirus program or a company network that checks secure connections. OpenSkydive trusts the certificates your system trusts as well as its own list. Every other certificate is refused. |
| **AI-12** | A slow or busy internet connection can still download the private model and reach the online services. OpenSkydive gives each address of a server up to a second to answer before it tries the next one. |
| **AI-13** | If the private AI needs more than 30 seconds for a picture of your screen, it gets smaller ones until you restart OpenSkydive. That takes less than half the time, but small print is harder for it to read. |
| **AI-14** | Downloads and online services use the proxy that’s set on your computer, as your browser does. That includes programs such as V2Ray in “system proxy” mode. OpenSkydive notices when you turn them on or off. A server on this computer is always reached directly, and so is one on your network without a secure connection. |
| **PERM-1** | OpenSkydive never draws a fake system dialog in the app. |
| **PERM-2** | A permission that’s off never blocks setup. OpenSkydive says what won’t work and offers to fix it later. |
| **PERM-3** | It notices by itself when you’ve turned something on. You don’t have to come back and press a button. |
| **PERM-4** | Dragging always has another way: the **+** button in the same list. |
| **PERM-5** | On a Mac, OpenSkydive can remove its own old entry from the list if that entry is broken. Only after you press the button, and it can never give itself access. |
| **PERM-6** | **Settings → Access → Check my computer** reports capture, display size and scale, keyboard focus, pointer position and voice separately. Each check stays local. It discards the test picture, sends no input, and never records a microphone sample. An unavailable or skipped test must say so. If Windows can’t read the selected screen, suggest checking screen capture in Windows Settings. If a Linux capture check runs but fails, report the failure without assuming a permission is off. Never switch capture methods. |
| **PERM-7** | On GNOME either access row tests both permissions. After a successful test, setup shows both as on for this visit and lets you continue. If GNOME gives only part of the access, OpenSkydive drops that saved choice and waits for you to try again. Cancelling the dialog keeps the option to continue later. On Hyprland and X11, **Check screen** takes one local picture, discards it and shows **On** for this visit only if the check succeeded. |
| **BAR-1** | Pointing at the idle bar reveals Settings without moving the microphone. Typing widens it. **Stop** is in the same place whenever OpenSkydive is listening, working, recording or waiting. |
| **BAR-2** | The bar says what it’s doing, but never shows the words it’s typing. |
| **BAR-3** | It gives the keyboard back to the window you came from before it acts there. Opening it from its icon in the Windows taskbar, or while Start is open, gives it to the window you used before that. An AI’s text never goes to the taskbar, because that opens Windows Search. A Mac brings OpenSkydive forward when you click the bar or start OpenSkydive, so OpenSkydive brings your app forward again, also when you hide the bar after a click. On Windows, the bar can take a moment to notice it lost focus. OpenSkydive waits briefly for the bar and Windows to agree. If you return to the bar or another window gets the keyboard, it pauses. |
| **BAR-4** | It stays visible while your words become text. It hides for a screen capture or a click below it, then comes back, even if you interrupt with a new request. The bar returns without taking the keyboard while a local vision model studies a picture. For other foreground pictures and close-ups it comes back if the model is still thinking after 600 ms. It hides again before another picture or an action. A click back in the bar pauses the task. OpenSkydive still checks the target against the original picture. If you hid the bar, it stays hidden. |
| **BAR-5** | The bar can’t approve anything. Questions have their own window. |
| **BAR-6** | If something goes wrong, your request is kept, so you don’t have to say it again. |
| **BAR-7** | Everything in it works with the keyboard and has a name for screen readers. Holding Enter to send a typed request submits it once. Only a fresh press can start or stop listening. |
| **BAR-8** | The bar, the pointer and questions stay above other windows, also above a full-screen one and the taskbar. |
| **VOICE-1** | **Settings → Voice** always says who hears you. If it isn’t only your computer, OpenSkydive names the company. |
| **VOICE-2** | If speech is turned into text here and that fails, voice stops. Your sound is never sent to an AI instead. An expired local transcript or model reply can’t start an action, even if it arrives after the deadline. |
| **VOICE-3** | Opening the bar starts listening. Hiding it stops listening. You can turn the first part off. |
| **VOICE-4** | When an AI hears you directly, opening the bar doesn’t start listening, unless you turned that on yourself. |
| **VOICE-5** | Opening at login never turns on the microphone. |
| **VOICE-6** | OpenSkydive never saves your voice. |
| **VOICE-7** | If it didn’t catch what you said, it lets you try again. It doesn’t guess. A short noise without words isn’t a request, so nothing is said about it. An AI gets the words as they were recognized, and is told that one of them can be misheard. |
| **VOICE-8** | If the microphone delivers nothing for 5 seconds, for example because it was unplugged, listening ends. A quiet room is fine. |
| **VOICE-9** | Voice is never the only way. Anything you can say, you can type. |
| **VOICE-10** | While you pause in the middle of a request, the bar keeps listening and Stop stays in reach. Nothing goes to an AI until the pause is over. A live voice connection hears you the whole time, and decides by itself when you’re done. |
| **VOICE-11** | Releasing the screen after a request leaves the microphone alone, even if it’s still starting. If the cancelled request was still opening the screen, the next request can start immediately. A late screen belongs only to the cancelled request and is released. Stop releases both the screen and the microphone. |
| **VOICE-12** | A final, standalone local voice command to stop ends the current session without a new picture, model request or desktop action. A partial transcript, typed message or late result from an older turn cannot trigger it. |
| **VOICE-13** | When speech is turned into text on your computer, only recognized words interrupt a request that’s under way. No new step starts until it’s clear whether a sound was speech. If that can’t be found out, the request stops and the bar says why. **Stop** and Esc never wait for that. |
| **VOICE-14** | On **Automatic**, you can change languages from one request to the next. The languages your computer is set to only decide when it isn’t clear which one you spoke. A language chosen in Settings is always the one that’s used. |
| **CMD-1** | The whole sentence has to match. “Scroll down and then send it” isn’t a built-in command, so it goes to your AI in one piece. When Gemini Live has heard exactly “open a new tab” before the first action, it can send only the open-tab shortcut, once. The transcript alone sends no keys and the usual reviews still apply. |
| **CMD-2** | “Hey OpenSkydive”, “can you” and “please” are fine, but not needed. “Hey OpenSkydive” doesn’t turn on the microphone. |
| **CMD-3** | Built-in commands that you say or type run without a question, because you asked for exactly that. |
| **CMD-4** | What comes after `type` is typed as it is, even if it looks like a command. |
| **CMD-5** | “A little more” only works within 15 seconds of scrolling, and it scrolls the same way. |
| **CMD-6** | `open` only starts apps on a fixed list. OpenSkydive never searches for a program by a name it was given. For an unlisted app, the AI can use a clearly identified icon on the screen or explain the limit. On Windows, `open chrome` checks Chrome’s standard system folders first, then the current user’s installation. On Linux it starts Google Chrome, or Chromium if Chrome isn’t installed, and `open settings` follows the desktop in use. A local launch says **Done** only if OpenSkydive can identify the requested app in front. Otherwise it asks **Did that work?** without taking a picture or trying again. |
| **CMD-7** | “Press Command A” and “Press Command+A” mean the same local shortcut. A shortcut must end with exactly one key, which can have a name like “Page Down”. |
| **CMD-8** | Sentence endings such as 。, ！ and ？ work on complete commands. A period that names a key, as in `press primary+.`, stays part of the shortcut. In Chinese, “往上滑” and “往下滑” scroll up and down locally. Spanish “Desplázate hacia abajo” and “Desplázate hacia arriba” stay local when Whisper writes the verb as “desplazate” or “desplásate”. Only complete commands match. |
| **WEB-1** | Only the bar accepts these typed commands. They end any live session and stay out of model requests and retries. The website receives the visit and any information you submit. |
| **WEB-2** | One HTTPS origin per temporary session. The window has no access to your regular profile, desktop input, app bridge, downloads or new windows. |
| **WEB-3** | Each click, field replacement or drop-down choice needs one visible, stable, enabled control and fresh approval by hand. Show the site, control, any named group and a preview or exact words. Recheck the same page, dialog, group, control and option before acting. Refusal, takeover or a changed target ends the attempt. |
| **WEB-4** | Stop cancels pending work. It leaves the page open. Neither the pointer nor the system keyboard is needed to perform the action. A site may ignore it or execute its own code. |
| **WEB-5** | Wait up to 1.5 seconds for readiness without acting. A named row or group must be unique. Stay inside the active modal dialog. Check selections, checkboxes, radio buttons and reported expansion changes locally. Tell the person if the result is unclear. Never repeat an action automatically. |
| **SEE-1** | OpenSkydive shares one screen at a time. Without a choice, that’s the one you use when a request starts, and it only changes during the request if OpenSkydive itself opens a window elsewhere. A live conversation can change screens between requests, never during one. A choice in Settings lasts until you change it or quit. If the chosen screen goes away, sharing stops until you choose again. GNOME uses its own screen chooser. |
| **SEE-2** | Without a live conversation, a picture goes to the AI only when you ask for something and while that request runs. |
| **SEE-3** | A live conversation keeps sharing while it listens, even when you’re quiet. OpenSkydive says so before it starts, and Stop ends it. |
| **SEE-4** | Pictures for the AI are never saved to disk by OpenSkydive. |
| **SEE-5** | While a question is open, no new picture goes to the AI. |
| **SEE-6** | OpenSkydive’s own pointer isn’t in the pictures. |
| **SEE-7** | OpenSkydive can read the names of visible buttons in the target window on the shared screen. The names stay on your computer unless you turn on **Share button names**. Which box has the keyboard, where it is and whether a control is checked, selected or expanded stay on your computer even with sharing on. OpenSkydive never reads what’s inside text or password fields. |
| **SEE-8** | A close-up is a read-only step. Up to three per request, each between 1% and 50% of each display dimension. Only the crop goes to the same connection for that step. If that part of the screen has changed since the AI saw it, the crop is discarded and the AI gets the whole screen again instead. No extra labels, files or clipboard writes. |
| **SEE-9** | The full image used for safety checks and the crop come from one capture. Map the next point back to the shared screen, check the target and ask as usual. No input if the display changes or the point falls outside the crop. |
| **ACT-1** | A click or key press is sent at most once. OpenSkydive never repeats one by itself, even if it can’t tell whether it worked. |
| **ACT-2** | The target is checked again right before the click, and before OpenSkydive’s own pointer gets there. If it moved or changed, OpenSkydive doesn’t click. ACT-19 says what counts where nothing ever stands still. |
| **ACT-3** | Typing and keys only go to the window they were meant for, and to the box in it that had the keyboard. If another window is in front, or none for longer than a moment, or another box has the keyboard, or the words in the box were changed by someone else, OpenSkydive stops. It can check this on a Mac, on Windows and on X11. On Wayland, the whole screen has to look the same. If an app doesn’t say which box has the keyboard, the check gets stricter, never weaker. If you click something or press a key right after OpenSkydive’s own click or keys, or click while it types, the rest of the text doesn’t follow you there. On Linux, OpenSkydive can’t count your clicks, so the whole window has to look the same. X11 can say that nobody has touched the mouse or keyboard since. Then the box counts, or in a window that never stands still, the place that OpenSkydive itself just clicked. |
| **ACT-4** | If nothing visibly changed, OpenSkydive says that it isn’t sure. It never claims that something worked just because it clicked. After a final click, a window that appears on the next look counts as a result. A blinking caret alone doesn’t. |
| **ACT-5** | If you’re holding a mouse button, OpenSkydive waits up to 5 seconds for you to let go, and then pauses. If a drag begins while it borrows your mouse, it gives it back without clicking. Ordinary mouse movement doesn’t interrupt a request. Linux doesn’t say whether a button is down, so there OpenSkydive waits up to 5 seconds for the shared pointer to rest, and then pauses. |
| **ACT-6** | If OpenSkydive uses the clipboard to type, it restores what you had there unless you copied something else. If it can’t confirm the clipboard still holds its own text in time, it skips the paste and leaves any newer copy alone. |
| **ACT-7** | A change to the display layout stops work. A focus change cannot redirect pending input. If OpenSkydive’s own step opens a window on another display in automatic mode, it skips the remaining actions and looks again. The Dock or taskbar making room doesn’t count as a layout change. A Mac can also signal a brightness change without naming a display setting. OpenSkydive continues only if the same displays, main screen, positions, sizes, rotation and scale are confirmed. |
| **ACT-8** | Windows can block input to apps running as administrator. If Windows accepts only part of a step or none of it, OpenSkydive stops and asks you to check what happened before finishing the step yourself. It can’t tell why Windows blocked it. |
| **ACT-9** | While you type elsewhere, a voice task on Mac or Windows can still read, point and press a visible button directly. It rechecks the window and button before pressing. If it needs to borrow your pointer or use the keyboard, it pauses. |
| **ACT-10** | If a shortcut fails, OpenSkydive tries to release every key it pressed, in reverse order. One failed release can’t skip the rest. |
| **ACT-11** | When the app reports a clear state before a single click, the same checkbox or switch must toggle, tab or radio button must be selected, or submenu must open or close. If OpenSkydive can’t confirm that, it skips the remaining steps. After clicking an unselected tab as the last step, OpenSkydive waits briefly for the document to appear before showing the AI the new view. |
| **ACT-12** | When OpenSkydive knows which Mac or Windows app a launch will bring forward, it waits for that app and checks again before the next input. A different app coming forward can’t release the input. |
| **ACT-13** | Each model response can use its screen once. A newer observation or Stop invalidates the previous one, even if the pixels match. A click after a click, typing, shortcut, scroll or app launch needs a new view, so a batch with one runs only up to it (RUN-2). Reject any other invalid batch as a whole before input. For the first spoken action in Gemini Live, compare the target with the picture available when the request began, even if newer video has arrived. |
| **ACT-14** | With **Share button names** on, a full view can include up to 48 one-use references. A click by reference must be the only step, with no coordinates. Recheck the original control after approval and just before input. A missing, ambiguous, changed or unsupported target stops the action. Never retry it as a click at a point. |
| **ACT-15** | After an AI scroll, look for movement in the requested direction near the pointer. On Linux, check for Stop and a change of window before and after each result capture. Where the mouse goes after the scroll doesn’t matter. After typing, check the field when its location is known. An unrelated change elsewhere cannot confirm either action. Check late results without sending the input again. |
| **ACT-16** | Repeated or alternating ineffective actions pause the request. Give a specific next step. An app can react late. If its result shows in a later picture, it counts. If the AI finishes and nothing shows for its last step yet, OpenSkydive looks again for up to a second before it asks **Did that work?**. That sends no input and no picture. Where OpenSkydive can count your own clicks and keys, a change after one of them doesn’t count, unless it’s the typed text or the scroll itself. A control that didn’t confirm its state, a workflow and a lesson keep their stricter check. **Look again** can inspect the result of a model request but cannot replay input. A local workflow or number stays local. |
| **ACT-17** | One window only checks the same window before and after capture and before input. Only native button presses, plain text, navigation keys, waits and marks are eligible. Keep live sharing, global shortcuts, pointer fallback, recording and copying out of this mode. |
| **ACT-18** | A step that wasn’t sent because its picture changed can be decided again by the AI, never sent again by OpenSkydive itself. That needs a calm screen or one that never is, a new picture and the same checks, at most twice in a row. For text or a key, a click or another key that works in between doesn’t start the count again. A different window or box, your own click or key before typing, a step you allowed, a named reference, a workflow, **One window only** and Stop still end it, also while OpenSkydive waits for calm. A key you press right after OpenSkydive’s own click into a box doesn’t. The AI looks again and can choose that click once more, which counts as one of the two. This isn’t possible for a button that the app names. If nobody knows which window has the keyboard, or after a click that wasn’t sent, no text goes out before a new click or app launch, and no key such as Enter. Keys that only move around still work. If the AI ends without a word after that, or after OpenSkydive held text back because you clicked something else, OpenSkydive doesn’t call it done. |
| **ACT-19** | Where nothing ever stands still, the button or box itself must look the same, or what’s right at the pointer if the app names neither. The place has to be watched first, and a change that comes to rest is an ordinary change. Something can pass right over it, such as snow, so OpenSkydive compares it up to four times. If a mistake would cost something, everything around it that stands still must look the same too. A button that moves by itself, such as one that glows, needs the app to confirm the same button in the same place, and only an ordinary single click may follow. A text box that does needs the same box, and no click or key from you. If OpenSkydive can compare only a whole window or screen, nothing changes, and it pauses. On X11, text can still follow OpenSkydive’s own click into the same window. The spot of that click must look the same, and nobody may have touched the mouse or keyboard since. |
| **ASK-1** | Only a person can approve. Time running out, an AI’s answer or something on a page never can. |
| **ASK-2** | No answer within 24 seconds means no. |
| **ASK-3** | “Allow” covers one action. The next one asks again. |
| **ASK-4** | The question names the button or key and the app, and shows the exact words with hidden characters made visible. Key names such as “Page Up” and “Page Down” keep both words, including after a modifier. The question never shows the AI’s own description of its plan. |
| **ASK-5** | Saying “Allow” counts only if it’s the whole sentence and was said after the question appeared. It’s always recognized on your computer, and never sent to an AI. |
| **ASK-6** | Paying, deleting, running a command and clicking something OpenSkydive can’t read need a click or the keys. A video playing on your computer could say “Allow” too. |
| **ASK-7** | Saying no is easier than saying yes. “No”, “Stop”, “Cancel” and the words on the other button all work. |
| **ASK-8** | The effect the AI declares for a step can add a question. It can’t take away one that OpenSkydive has its own reason for. Changing the order of modifier keys or repeating one can’t skip a question. |
| **ASK-9** | A click in the first 400 milliseconds is ignored, because it was probably meant for something else. Long text has to be scrolled to the end first. |
| **ASK-10** | After “Allow”, OpenSkydive checks the app and the target once more. For typing and keys, the target is the box that gets them. If they changed, it doesn’t act. Something moving elsewhere on the screen doesn’t count. On a Mac, a click on “Allow” brings OpenSkydive forward, so it first gives the keyboard back to the app you were in. |
| **ASK-11** | Clicking a number always asks, and so do the sensitive steps of a workflow, even with **Never**. |
| **ASK-12** | If you say no or don’t answer, nothing is done, and you can ask for it again with one button. |
| **STOP-1** | After Stop, nothing more is clicked or typed. Work that was still waiting is thrown away. |
| **STOP-2** | Stop also ends the microphone, screen sharing and the connection to the AI. |
| **STOP-3** | A late answer from an AI can’t start anything again. A request that reaches a closed connection can’t take a new picture or replace the last reply. |
| **STOP-4** | Stop can’t undo a click that already reached an app, and OpenSkydive doesn’t pretend that it can. |
| **STOP-5** | **Carry on** looks at the screen before resuming a request, because part of the work may be done already. If no words came through yet and the microphone is still on, the bar returns to **Listening** with the same microphone. |
| **STOP-6** | On Windows, a key that doesn’t type anything and is already stuck down when you send a request or start listening doesn’t count as typing. That covers input method keys such as Hangul or Kanji, Caps Lock, F13 to F24, and media and volume keys. Pressing it again counts as keyboard use. Another key that stays down, such as Ctrl, still pauses, because it would change what OpenSkydive types. The pause says so. |
| **STOP-7** | Opening the bar during work pauses it. A pending local search can’t go on to ask the AI, and a delayed app launch is cancelled. The next spoken request can give the keyboard back unless you typed in the bar. |
| **STOP-8** | On Windows, pressing a layout-specific key such as the extra key on an ISO keyboard during review prevents the pending text from being typed. The keyboard check includes [VK_OEM_8 and VK_OEM_102](https://learn.microsoft.com/en-us/windows/win32/inputdev/virtual-key-codes). |
| **MARK-1** | A mark never clicks, and you can click straight through it. |
| **MARK-2** | Marks go away after 7 seconds, with your next request or with Stop. |
| **MARK-3** | The local search needs one match. It can’t choose between two controls with the same name or assume the first is unique if it runs out of time or reaches a search limit. |
| **MARK-4** | A mark doesn’t cover what it points at. |
| **NUM-1** | Up to 48 numbers, for 20 seconds. |
| **NUM-2** | A number is used once. After that, or if the window changes, ask for new ones. Hiding the numbers or asking for a new list cancels any earlier lookup or pending preview. |
| **NUM-3** | Clicking a number always asks first and shows which button it is. Speech can mishear a number. |
| **NUM-4** | A number that isn’t there is never guessed, and never passed on to an AI. **Try again** and **Carry on** keep a numbered selection local even after the numbers disappear. Without numbers on the screen, a request that names something, such as “Click three dots” or “Click one of the results”, is no selection and goes to the AI. |
| **NUM-5** | Buttons with an unclear position are left out instead of getting a wrong number. |
| **FLOW-1** | Workflows run on your computer and never go to an AI, not even a misspelled one. |
| **FLOW-2** | What you fill in is always treated as plain text. It can’t turn into a command. |
| **FLOW-3** | Clicks, typing and other sensitive steps ask every time, whatever you chose under **Ask before**. |
| **FLOW-4** | A step that names a control needs one match in a completed search. If a step fails, the rest is skipped. Steps that are done stay done. |
| **FLOW-5** | Saving and deleting only work by typing. Running and listing also work by voice. |
| **FLOW-6** | The steps are saved as plain text. What you fill in isn’t saved. |
| **FLOW-7** | Before input, including after approval, confirm that each required state still belongs to one matching control in the same window. On Windows a separate read-only helper repeats the named search during replay. A partial list cannot pass it. Preserve older saved labels literally. |
| **FLOW-8** | A sentence ending after a workflow name can be ignored. Preserve punctuation in typed values, and never turn a punctuation-only voice input after `with` into a different workflow name. |
| **FLOW-9** | Learning starts only from the bar. It keeps supported actions in memory as templates. Typed values and click targets become fresh inputs. It never records personal keystrokes, screen content, requests or replies. Editing is local, even when the command is incomplete. Only a separate, valid save can write a file. |
| **REC-1** | A recording lasts 1 to 15 seconds and never has sound. |
| **REC-2** | The bar shows red while it records. Red is kept for recording and deleting, so it always means something. |
| **REC-3** | If an AI wants to record, OpenSkydive asks you first, unless you chose **Never**. If you asked for it yourself with the built-in command, it starts. |
| **REC-4** | Both stay on your computer. OpenSkydive doesn’t upload them. |
| **CLI-1** | It uses the same commands and the same checks as the app. Built-in commands still run when the CLI detects a custom gateway without a model. Explicit provider and model options are checked before any command runs. The CLI rejects workflows, numbered controls and commands for the app’s browser locally. You can still open your default browser. |
| **CLI-2** | It asks in your terminal, with a new four-digit code each time. The question makes hidden characters visible, including line separators and Hangul fillers. A script can’t answer, so piping `yes` into it approves nothing. |
| **CLI-3** | Where it can’t ask or can’t tell which window is in front, it does nothing. |
| **CLI-4** | Keys come from the environment. It never reads the ones saved in the app. |
| **CLI-5** | The built-in `type` command keeps spaces and tabs in the supplied text, including at the end. The videos folder is Movies on a Mac and Videos on Windows. On Linux the CLI reads the desktop’s folder names from `user-dirs.dirs`. A missing entry uses the usual English name. A configured path must point to an existing folder. |
| **CLI-6** | With `--json`, a provider selection error produces one error event on stdout before any action. In plain text mode the same error goes to stderr. |
| **CLI-7** | If PowerShell explicitly reports a security block while capturing the screen, the CLI explains the block without printing helper output or retrying capture. |
| **CLI-8** | When asked to scroll at a specific point, the CLI can correct a small positioning error. It checks the exact point again before scrolling once. Stop or a changed target prevents the scroll. |
| **SET-1** | Every row shows its current value, so you don’t have to open it to find out. |
| **SET-2** | A good default is better than another setting. New settings need a reason. |
| **SET-3** | A setting that doesn’t do anything for you isn’t shown. |
| **SET-4** | Anything that changes who gets your voice, screen or words says so on the same page. |
| **SET-5** | An update never changes something you chose, unless it tells you. |
| **SET-6** | One window only remembers the restriction across restarts. Each new selection needs a typed command and a unique native window. Stop forgets the selection. A missing or ambiguous source, a move or a change of focus cannot authorize a display or another window. |
| **HOME-1** | The menu only shows what works right now. While OpenSkydive is busy, **Stop** is at the top. If the menu window closes or its contents crash, the next click recreates it with the current choices. A late error from the old menu can’t open another one. |
| **HOME-2** | If something is off, the way to fix it comes first. |
| **HOME-3** | Back, Escape, Cancel, Close and a failed save keep the previous shortcut working. If another app takes those keys while you’re recording, Settings shows **Not set**. OpenSkydive warns you about keys already in use. Shift as the only modifier works with F1 through F24, so typing a capital letter won’t open the bar. |
| **HOME-4** | Opening at login is your choice. OpenSkydive then waits quietly: no bar, no microphone, no sharing. |
| **HOME-5** | **Quit OpenSkydive** really quits, including its speech and AI programs. |
| **HOME-6** | There’s only ever one OpenSkydive running. Opening it again brings back the bar. |
| **HOME-7** | On Mac, **Dock** and **Both** show the full OpenSkydive app icon at launch and after opening a window. **Menu bar** hides it. If the Dock can’t appear, the menu stays available. |
| **FIX-1** | Never a dead end. Every problem offers a next step. If Ollama’s model can’t see pictures, OpenSkydive asks you to choose one that can. If Ollama or Studio takes more than two minutes, it suggests a smaller model or a shorter request. |
| **FIX-2** | No error codes. Name the company or the thing, then the way out. If the local model can’t start, the steps help you with that model. A failed download has its own recovery steps. If a reply contains an error instead of an answer, OpenSkydive keeps the service’s raw reply private. |
| **FIX-3** | Messages and logs never contain a key. |
| **FIX-4** | OpenSkydive offers another AI. It never switches for you. When Google explicitly declines Gemini because of your location, both setup and live voice explain why. You can choose another AI. |
| **UPD-1** | The Windows fork checks this repository only when the person requests a check. No periodic check or automatic download runs. |
| **UPD-2** | It never restarts by itself. |
| **UPD-3** | OpenSkydive does not install updates automatically. A release link never authorizes installation. Internal unsigned builds are identified as unsigned and require separate manual verification. |
| **UPD-4** | The check contains nothing about you, your settings or what you do. GitHub sees your IP address, as any website does. |
| **UPD-5** | A manual update check accepts this project's compatible OpenSkydive asset names and offers this repository's release page. It rejects upstream package names. |
| **UPD-6** | A failed manual check explains the failure. It does not silently switch repositories or download a replacement. |
| **UPD-7** | Leaving an update notice for Settings or another request dismisses it. It never starts a download or restart. A later manual check can run. |
| **LANG-1** | All app text can be translated, including tooltips, screen reader labels and permission messages. Nothing is written straight into a screen. The Gemini Live description names who receives your voice and screen in each language. |
| **LANG-2** | There’s room for text that’s 40% longer than English, and for languages that read from right to left. |
| **LANG-3** | If the speech program doesn’t know your language, OpenSkydive says so instead of writing nonsense. |
| **DATA-1** | OpenSkydive doesn’t collect anything about how you use it. |
| **DATA-2** | Saved keys stay in the main part of the app. Its windows can’t read them back, and apps that OpenSkydive opens don’t get them. |
| **DATA-3** | A new place that data goes to, a new permission or a new saved value is explained in SECURITY.md in the same change. |
| **DATA-4** | The speech and AI programs inside the app only listen on your own computer, at a secret address. |
| **DATA-5** | OpenSkydive’s windows can’t open other pages, and have no more access than they need. |

## 原型与实现索引

此目录用于开发核对，包括少量保留的兼容性原型。Windows 实际流程和未验收项以本指南前述范围为准。

### Setup

`welcome` · Welcome

<img src="design/screens/welcome.jpg" width="500" alt="Welcome">

`mic` · Turn on the microphone

<img src="design/screens/mic.jpg" width="500" alt="Turn on the microphone">

`mic-prompt` · The Mac asks

<img src="design/screens/mic-prompt.jpg" width="500" alt="The Mac asks">

`voice-try` · Try your voice

<img src="design/screens/voice-try.jpg" width="500" alt="Try your voice">

`voice-heard` · It heard you

<img src="design/screens/voice-heard.jpg" width="500" alt="It heard you">

`shortcut` · Shortcut

<img src="design/screens/shortcut.jpg" width="500" alt="Shortcut">

`shortcut-done` · Shortcut pressed

<img src="design/screens/shortcut-done.jpg" width="500" alt="Shortcut pressed">

`ready` · Ready

<img src="design/screens/ready.jpg" width="500" alt="Ready">


### Choose your AI

`ai` · Four ways

<img src="design/screens/ai.jpg" width="500" alt="Four ways">

`chatgpt` · ChatGPT: sign in

<img src="design/screens/chatgpt.jpg" width="500" alt="ChatGPT: sign in">

`chatgpt-done` · ChatGPT: connected

<img src="design/screens/chatgpt-done.jpg" width="500" alt="ChatGPT: connected">

`local` · On this computer

<img src="design/screens/local.jpg" width="500" alt="On this computer">

`local-getting` · On this computer: downloading

<img src="design/screens/local-getting.jpg" width="500" alt="On this computer: downloading">

`local-stopped` · On this computer: download stopped

<img src="design/screens/local-stopped.jpg" width="500" alt="On this computer: download stopped">

`local-space` · On this computer: not enough space

<img src="design/screens/local-space.jpg" width="500" alt="On this computer: not enough space">

`key` · API key: empty

<img src="design/screens/key.jpg" width="500" alt="API key: empty">

`key-google` · API key: Google

<img src="design/screens/key-google.jpg" width="500" alt="API key: Google">

`key-openrouter` · API key: OpenRouter

<img src="design/screens/key-openrouter.jpg" width="500" alt="API key: OpenRouter">

`key-which` · API key: which service?

<img src="design/screens/key-which.jpg" width="500" alt="API key: which service?">

`key-unknown` · API key: not recognized

<img src="design/screens/key-unknown.jpg" width="500" alt="API key: not recognized">

`server` · Your own server

<img src="design/screens/server.jpg" width="500" alt="Your own server">

`server-done` · Your own server: connected

<img src="design/screens/server-done.jpg" width="500" alt="Your own server: connected">

`server-name` · Your own server: type the model

<img src="design/screens/server-name.jpg" width="500" alt="Your own server: type the model">

`server-none` · Your own server: no answer

<img src="design/screens/server-none.jpg" width="500" alt="Your own server: no answer">


### Permissions

`access` · Two permissions

<img src="design/screens/access.jpg" width="500" alt="Two permissions">

`access-drag` · Drag OpenSkydive into the list

<img src="design/screens/access-drag.jpg" width="500" alt="Drag OpenSkydive into the list">

`access-done` · Both on

<img src="design/screens/access-done.jpg" width="500" alt="Both on">

`linux-voice` · Linux: voice

<img src="design/screens/linux-voice.jpg" width="500" alt="Linux: voice">

`linux-share` · Linux: share your screen

<img src="design/screens/linux-share.jpg" width="500" alt="Linux: share your screen">


### Practice

`practice-1` · Task 1: do it for me

<img src="design/screens/practice-1.jpg" width="500" alt="Task 1: do it for me">

`practice-1-done` · Task 1: done

<img src="design/screens/practice-1-done.jpg" width="500" alt="Task 1: done">

`practice-2` · Task 2: show me how

<img src="design/screens/practice-2.jpg" width="500" alt="Task 2: show me how">

`practice-3` · Task 3: ask me first

<img src="design/screens/practice-3.jpg" width="500" alt="Task 3: ask me first">

`practice-3-done` · Task 3: done

<img src="design/screens/practice-3-done.jpg" width="500" alt="Task 3: done">


### The bar

`bar` · Idle

<img src="design/screens/bar.jpg" width="500" alt="Idle">

`bar-typing` · Typing

<img src="design/screens/bar-typing.jpg" width="500" alt="Typing">

`bar-listening` · Listening

<img src="design/screens/bar-listening.jpg" width="500" alt="Listening">

`bar-working` · Working

<img src="design/screens/bar-working.jpg" width="500" alt="Working">

`bar-pointer` · Its own pointer

<img src="design/screens/bar-pointer.jpg" width="500" alt="Its own pointer">

`bar-done` · Done

<img src="design/screens/bar-done.jpg" width="500" alt="Done">

`bar-reply` · Reply

<img src="design/screens/bar-reply.jpg" width="500" alt="Reply">

`bar-long` · Long reply

<img src="design/screens/bar-long.jpg" width="500" alt="Long reply">

`bar-recording` · Recording

<img src="design/screens/bar-recording.jpg" width="500" alt="Recording">

`bar-paused` · Paused

<img src="design/screens/bar-paused.jpg" width="500" alt="Paused">

`bar-missed` · Didn’t catch that

<img src="design/screens/bar-missed.jpg" width="500" alt="Didn’t catch that">


### Asking first

`ask-send` · Send

<img src="design/screens/ask-send.jpg" width="500" alt="Send">

`ask-click` · Click

<img src="design/screens/ask-click.jpg" width="500" alt="Click">

`ask-type` · Type

<img src="design/screens/ask-type.jpg" width="500" alt="Type">

`ask-pay` · Pay

<img src="design/screens/ask-pay.jpg" width="500" alt="Pay">

`ask-delete` · Delete

<img src="design/screens/ask-delete.jpg" width="500" alt="Delete">

`ask-record` · Record

<img src="design/screens/ask-record.jpg" width="500" alt="Record">

`ask-cancelled` · Cancelled by accident

<img src="design/screens/ask-cancelled.jpg" width="500" alt="Cancelled by accident">

`ask-timeout` · No answer

<img src="design/screens/ask-timeout.jpg" width="500" alt="No answer">


### On screen marks

`mark-label` · Pointer

<img src="design/screens/mark-label.jpg" width="500" alt="Pointer">

`mark-box` · Box

<img src="design/screens/mark-box.jpg" width="500" alt="Box">

`mark-line` · Underline

<img src="design/screens/mark-line.jpg" width="500" alt="Underline">

`mark-numbers` · Numbers

<img src="design/screens/mark-numbers.jpg" width="500" alt="Numbers">


### Settings

`settings` · Settings

<img src="design/screens/settings.jpg" width="500" alt="Settings">

`settings-ai` · Your AI

<img src="design/screens/settings-ai.jpg" width="500" alt="Your AI">

`settings-ai-google` · Your AI with a Google key

<img src="design/screens/settings-ai-google.jpg" width="500" alt="Your AI with a Google key">

`settings-switch` · Switch AI

<img src="design/screens/settings-switch.jpg" width="500" alt="Switch AI">

`settings-voice` · Voice

<img src="design/screens/settings-voice.jpg" width="500" alt="Voice">

`settings-voice-chatgpt` · Voice heard by ChatGPT

<img src="design/screens/settings-voice-chatgpt.jpg" width="500" alt="Voice heard by ChatGPT">

`settings-voice-google` · Voice with a live conversation

<img src="design/screens/settings-voice-google.jpg" width="500" alt="Voice with a live conversation">

`settings-language` · Language

<img src="design/screens/settings-language.jpg" width="500" alt="Language">

`settings-ask` · Ask before

<img src="design/screens/settings-ask.jpg" width="500" alt="Ask before">

`settings-ask-never` · Ask before: never

<img src="design/screens/settings-ask-never.jpg" width="500" alt="Ask before: never">

`settings-access` · Access

<img src="design/screens/settings-access.jpg" width="500" alt="Access">

`settings-checks` · Computer check

<img src="design/screens/settings-checks.jpg" width="500" alt="Computer check">

`settings-checks-off` · Computer check with a problem

<img src="design/screens/settings-checks-off.jpg" width="500" alt="Computer check with a problem">

`settings-shortcut` · Shortcut

<img src="design/screens/settings-shortcut.jpg" width="500" alt="Shortcut">

`settings-shortcut-record` · Shortcut: recording

<img src="design/screens/settings-shortcut-record.jpg" width="500" alt="Shortcut: recording">

`settings-shortcut-taken` · Shortcut: already used

<img src="design/screens/settings-shortcut-taken.jpg" width="500" alt="Shortcut: already used">

`settings-more` · More

<img src="design/screens/settings-more.jpg" width="500" alt="More">

`settings-window` · One window only

<img src="design/screens/settings-window.jpg" width="500" alt="One window only">

`settings-commands` · What you can say

<img src="design/screens/settings-commands.jpg" width="500" alt="What you can say">

`settings-instructions` · Instructions

<img src="design/screens/settings-instructions.jpg" width="500" alt="Instructions">

`settings-updates` · Updates

<img src="design/screens/settings-updates.jpg" width="500" alt="Updates">


### Menus

`menu-mac` · Menu bar menu

<img src="design/screens/menu-mac.jpg" width="500" alt="Menu bar menu">

`menu-dock` · Dock menu

<img src="design/screens/menu-dock.jpg" width="500" alt="Dock menu">

`menu-working` · Menu while working

<img src="design/screens/menu-working.jpg" width="500" alt="Menu while working">

`menu-mic-off` · Menu with the microphone off

<img src="design/screens/menu-mic-off.jpg" width="500" alt="Menu with the microphone off">

`menu-tray` · Windows tray menu

<img src="design/screens/menu-tray.jpg" width="500" alt="Windows tray menu">

`menu-taskbar` · Windows taskbar menu

<img src="design/screens/menu-taskbar.jpg" width="500" alt="Windows taskbar menu">


### When something is off

`off-mic` · Pressed Don’t Allow

<img src="design/screens/off-mic.jpg" width="500" alt="Pressed Don’t Allow">

`off-mic-settings` · Microphone switch

<img src="design/screens/off-mic-settings.jpg" width="500" alt="Microphone switch">

`off-signin` · Closed the sign-in

<img src="design/screens/off-signin.jpg" width="500" alt="Closed the sign-in">

`off-access` · Skipped a permission

<img src="design/screens/off-access.jpg" width="500" alt="Skipped a permission">

`off-task` · A task needs a permission

<img src="design/screens/off-task.jpg" width="500" alt="A task needs a permission">

`off-ready` · Finished with something off

<img src="design/screens/off-ready.jpg" width="500" alt="Finished with something off">

`off-mic-later` · Microphone turned off later

<img src="design/screens/off-mic-later.jpg" width="500" alt="Microphone turned off later">

`off-offline` · Offline

<img src="design/screens/off-offline.jpg" width="500" alt="Offline">

`off-key` · Key not accepted

<img src="design/screens/off-key.jpg" width="500" alt="Key not accepted">

`off-limit` · Plan limit reached

<img src="design/screens/off-limit.jpg" width="500" alt="Plan limit reached">

`off-signed-out` · Signed out

<img src="design/screens/off-signed-out.jpg" width="500" alt="Signed out">

`off-server` · Server not answering

<img src="design/screens/off-server.jpg" width="500" alt="Server not answering">

`off-unsure` · Couldn’t confirm a click

<img src="design/screens/off-unsure.jpg" width="500" alt="Couldn’t confirm a click">

`off-protected` · Protected window

<img src="design/screens/off-protected.jpg" width="500" alt="Protected window">


### Updates

`update-asks-less` · Fewer questions

<img src="design/screens/update-asks-less.jpg" width="500" alt="Fewer questions">

`update-daily` · Automatic updates

<img src="design/screens/update-daily.jpg" width="500" alt="Automatic updates">

`update-getting` · Downloading

<img src="design/screens/update-getting.jpg" width="500" alt="Downloading">

`update-ready` · Ready to restart

<img src="design/screens/update-ready.jpg" width="500" alt="Ready to restart">

`update-manual` · Can’t update itself

<img src="design/screens/update-manual.jpg" width="500" alt="Can’t update itself">


### Windows

`win-welcome` · Welcome

<img src="design/screens/win-welcome.jpg" width="500" alt="Welcome">

`win-mic` · Microphone

<img src="design/screens/win-mic.jpg" width="500" alt="Microphone">

`win-ai` · Choose your AI

<img src="design/screens/win-ai.jpg" width="500" alt="Choose your AI">

`win-shortcut` · Shortcut

<img src="design/screens/win-shortcut.jpg" width="500" alt="Shortcut">

`win-practice` · Practice

<img src="design/screens/win-practice.jpg" width="500" alt="Practice">

`win-settings` · Settings

<img src="design/screens/win-settings.jpg" width="500" alt="Settings">
