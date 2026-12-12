# Air Lab

GMASTER AirLab 是用于 RoboMaster 空中系统设计、自查和检录准备的离线桌面工作台，包含三维装配展示、模型版本库、BOM、重量尺寸核对及安全测试记录。

![Air Lab 总览](docs/preview.png)

## 直接运行

下载本仓库后解压，将 `dist/GMASTER AirLab.exe` 与 `dist/RM2027_AirLab.html` 保持在同一目录，双击 EXE。

桌面版需要 Windows x64、已授权的 SOLIDWORKS、同套件的 eDrawings 和 Microsoft Edge WebView2。已在 SOLIDWORKS 2025 环境验证。程序从本机安装目录加载接口库，不包含 SOLIDWORKS 的 DLL 或安装包。

也可直接用新版 Edge 或 Chrome 打开 HTML，使用离线网页功能。普通浏览器支持 OBJ/STL，原生 SLDASM 读取需要桌面版。

## 已实现

- 拖入总装文件或装配文件夹，只读读取活动配置、子装配层级与实例位置。
- 实体、线框、自动爆炸图、零件标注与方向校正。
- 面级外观分组、碳纤维纹理、金属高光、平滑法线和近似接缝阴影。
- 多版本切换、替换模型和删除版本。替换时保留该版本填写记录。
- BOM 增删、用量、单件质量、缺项提示、重量构成、目标重量与预留。
- S76 重量尺寸联算，实测重量优先，完整 BOM 次之，实际三轴分别核验。
- 飞机、机库和通用检查表，包含条款出处、条件项 N/A、证据与负责人。
- 独立的安全测试记录、JSON 导入导出、CSV、打印和本地持久化。
- 逐显示器高 DPI，已核验 125%、150% 和 175% 缩放。

## 数据和模型

记录保存在当前 Windows 用户的 `LocalAppData/GmasterAirLab/Library` 所对应的 WebView2 存储中。网页直接打开时使用该浏览器自己的存储。更换运行目录或清理浏览器数据可能影响读取。

JSON 备份包含当前版本的表单记录，不包含整个模型库。请另外保存原始 CAD。删除版本会删除该版本本地模型和记录，保留磁盘源文件。

内置 Demo 已于 2026-12-12 从更新的“小飞机总装”重建，包含 65 个可见零件实例和 45 种网格。展示配色、光照与爆炸位移属于可视化效果。模型外廓不会自动写入实测栏。

## 开发与构建

源码位于 `airlab-src/`，运行目录为 `dist/`。已带处理后的 Demo 网格，普通构建不需要原始 CAD。

在仓库根目录执行

```powershell
python airlab-src/build.py
powershell -ExecutionPolicy Bypass -File airlab-src/desktop-build.ps1 -OutputName "GMASTER AirLab.exe"
```

网页构建仅需 Python 3。桌面构建还需要 .NET Framework C# 编译器及本机 SOLIDWORKS/eDrawings 接口库。构建脚本读取注册的 SOLIDWORKS 安装位置。

碳纤维贴图由网页构建器从本机 SOLIDWORKS 材质库读取，源贴图没有作为独立素材上传。缺少该贴图时需提供合适的本地纹理或接受默认表面。运行用 HTML 已包含构建时所需的显示资源。

`Extract.cs`、`Bake.cs` 和 `pack.py` 用于重新提取和烘焙内置 Demo，包含本次开发环境路径，需要按环境调整。它们不属于日常启动步骤。

## 验证

可选浏览器回归使用 Node.js、Playwright 和 Microsoft Edge。安装 Playwright 后，在根目录执行

```powershell
node airlab-src/surface-test.cjs
node airlab-src/manage-test.cjs
node airlab-src/orientation-test.cjs
```

测试使用临时浏览器上下文，不读取正式项目记录。原生总装测试另需可用的本机 CAD 文件及 SOLIDWORKS 许可。

## 已知限制

- 自动爆炸图按空间位置估算，不求解配合约束或无碰撞拆卸路径。
- 导入读取磁盘中已保存的活动配置。总装引用须可解析，缺失引用会提示。
- 材质和反射为实时近似，不保证与 SOLIDWORKS 的场景、灯光和全部外观映射逐像素一致。细小缝隙的阴影也可能存在近似误差。
- 规则依据用户提供的两份 2026-10-15 V1.0.0 手册，不自动追踪规则更新。航行外观灯自测要求仍待官方更新。
- 工具用于设计自查与检录准备，不代表官方检录结论，不含攻击控制功能。

## 仓库范围

本仓库包含开发源码、最新可运行文件、处理后的 Demo 显示网格和说明。未上传原始 SLDASM/SLDPRT、官方规则 PDF、用户填写数据、个人配置、临时截图或第三方运行库。

未指定开源许可证。第三方软件和资源仍适用其各自的授权条款。
