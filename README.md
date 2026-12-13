# 吉时课表 · Jishi Schedule

给吉林大学本科生用的非官方课表工具。通过学校统一认证登录，核对课程后保存在本机，之后可以离线查看每周课表和每日安排。支持 Android 和 Windows。

> **当前为试用版。** Windows 已验证能打开吉大登录页，课表解析和保存流程已用模拟数据测试。尚未用真实学生账号完成导入，也未在 Android 真机上验证。临时调课和考试安排请以学校通知为准。

[导入课表](#导入课表) · [从源码构建](#从源码构建) · [常见问题](#常见问题) · [使用说明](src/使用说明.txt)

## 界面预览

| Windows 周课表 | 窄屏日程 |
| :---: | :---: |
| <img src="docs/images/windows.png" alt="周课表按星期和节次排列，右侧展示所选日期的课程" width="760"> | <img src="docs/images/mobile.png" alt="窄屏日程按时间展示当天的课程、教师和地点" width="235"> |

两张图均使用虚构课程。窄屏预览由 Windows WebView2 渲染。

## 导入课表

1. 打开应用，点击右上角 **导入课表**。默认读取教务当前学期，也可以指定其他学期。
2. 选择 **登录并读取课表**，确认登录域名为 `cas.jlu.edu.cn`，在学校页面自行完成认证。
3. 进入 **我的课表** 后，应用会查询课程和校历。如果停留在门户首页，点击窗口上方的 **我的课表**。
4. 核对学期、第一周周一、周次和教室。检查预览中未能匹配的调停课提示，再点 **确认导入**。

**每台设备保存一张课表。** 确认导入会覆盖旧课表及手动修改。取消预览或读取失败时保留原表。换学期前可以在 **课表设置 → 复制或恢复课表备份** 保存一份副本。

### 日常使用

- **查看课程**　用左右箭头切换教学周，点「本周」回到当前周。切换到「日程」后选择日期，可查看当天的上下课时间、地点和教师。
- **手动修正**　点击课程可以编辑或删除，点加号可以新增。周次支持 `1-16`、`1-15单`、`2-16双` 和 `1-5,7,9-12`。
- **更新调课**　应用不会在后台同步。重新导入时会尝试合并可匹配的调停课记录，无法确定的安排需对照教务原表核实。
- **跨设备使用**　在另一台设备上独立登录导入，或粘贴备份文本，预览后确认恢复。

## 从源码构建

仓库包含源码与测试。GitHub 的 **Download ZIP** 下载的是源码，需要先在 Windows 上构建才能得到安装包。

| 目标 | 构建环境 | 运行环境 |
| --- | --- | --- |
| Windows | Windows 10/11 x64、Python 3.10+、.NET Framework 4.8 | Windows 10/11 x64、.NET Framework 4.8、[WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) |
| Android | Windows 10/11 x64、Python 3.10+、JDK 17 | Android 8.0 及以上，建议保持系统 WebView 更新 |
| 解析测试 | Node.js 20+ | 使用模拟响应，无需登录或安装 npm 依赖 |

在 PowerShell 中克隆仓库并进入根目录。构建 Android 时请确保可以直接运行 `java`、`javac` 和 `keytool`。

```powershell
git clone https://github.com/jcp05204-sudo/Jishi-Schedule.git
cd Jishi-Schedule
python -X utf8 src/build.py all
```

首次构建会从 NuGet 和 Google Android 仓库下载 WebView2 SDK、Android Platform 35 和 Build Tools 35。下载与中间产物保存在 `.build/`。如只需要一个平台，可将 `all` 换成 `win` 或 `android`。

| 构建产物 | 使用方法 |
| --- | --- |
| `dist/Jishi-Windows-x64.zip` | 完整解压，保留同目录下的 DLL 和 `app/`，运行 `Jishi.exe`。程序未做发行商代码签名。 |
| `dist/Jishi-Android.apk` | 将本地签名的 APK 传到手机安装。 |
| `dist/Jishi-Source.zip` | 双端构建时生成的源码、文档及测试归档。 |

**保管 Android 签名。** 首次构建在 `.signing/` 生成密钥和密码文件。请将两者一同私下备份，勿提交到 Git。覆盖安装必须沿用原签名。若需要卸载旧版，请先备份课表。

### 运行测试

```powershell
node src/tests/import.test.js
python -X utf8 src/build.py smoke
```

第一条命令离线测试学期选择、教学周解析、调课、停课、换教室、数据不完整及域名限制。第二条命令在 Windows 上启动独立测试窗口，检查界面、登录域名、导入确认、取消和备份恢复。测试会短暂打开学校登录页，无需输入账号。截图和日志位于 `.build/Smoke/`。

## 数据与隐私

学校登录页和本地课表界面使用独立视图。应用不读取登录表单中的密码或验证码。进入 `https://iedu.jlu.edu.cn/jwapp/sys/wdkb/` 后，读取脚本通过当前登录会话查询个人课表、校历和调停课等信息。应用不执行选课或退课操作。

Windows 在本机 WebView2 配置中保存课表，Android 使用应用私有的 SharedPreferences。课表及手动复制的备份均为明文，请勿公开分享。项目没有用于接收课表的第三方服务器。

## 常见问题

**统一认证完成后没有跳转怎么办？**

点击顶部「我的课表」。如果直达入口无法使用，返回并选择「从统一认证门户进入」。校外访问时请检查网络和学校 VPN。

**课程所在周与教务不一致怎么办？**

先在设置中检查第一周周一，再核对所选学期和课程周次。课表采用本科生院公布的 12 节作息，全校调休、特殊作息及未排定时间的课程需要另行核对。

**如何反馈导入问题？**

在 [Issues](https://github.com/jcp05204-sudo/Jishi-Schedule/issues) 说明系统版本、所选入口、复现步骤和脱敏后的错误提示。请勿附上学号、密码、验证码、Cookie、完整登录跳转地址或个人课表备份。

## 代码导航

| 路径 | 内容 |
| --- | --- |
| [src/app](src/app) | 两端共用的课表界面、周次计算、编辑与备份 |
| [src/app/read.js](src/app/read.js) | 教务查询、响应校验、调停课处理 |
| [src/android](src/android) | Android WebView、会话管理与本地存储 |
| [src/windows](src/windows) | Windows 桌面窗口及 WebView2 集成 |
| [src/tests](src/tests) | 模拟教务响应与 Windows 界面测试 |
| [src/build.py](src/build.py) | 构建、APK 签名与打包 |

## 参考资料

学校资料包括[本科生选课指南](https://jwc.jlu.edu.cn/fwzn/xs1/xkzn.htm)、[本科教学作息时间表](https://jwc.jlu.edu.cn/sksj.htm)和[2026 年秋季开学通知](https://xsc.jlu.edu.cn/info/1048/5828.htm)。

课表字段、校历查询和调停课记录的处理参考了 [JLU-Dela](https://github.com/ZincGluxx/JLU-Dela/blob/main/app/src/main/timetable/jlu.ts)、[jlu-mobile-schedule](https://github.com/con9uer666/jlu-mobile-schedule/blob/main/lib/data/providers/jlu_iedu.dart) 与 [JLUZonghe](https://github.com/LiangYu-ac/JLUZonghe/blob/main/jlu_toolkit/adjust.py)。感谢这些项目的维护者。
