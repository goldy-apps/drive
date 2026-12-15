# Goldy Magic Drive – iOS 本地相册原生验证版

此分支新增独立 SwiftUI / PhotoKit 测试入口；现有 GitHub Pages 网页、Goldy Account、云盘与数据均不修改。本版本仅照片（不含视频、相册分组、编辑、删除和备份），不是完整原生迁移。

## 安装（需 macOS、Xcode、Apple 签名）
1. 检出本分支，安装 XcodeGen（例如 `brew install xcodegen`）。
2. `cd ios-local && xcodegen generate`，打开 GoldyMagicDriveLocal.xcodeproj。
3. 在 Signing & Capabilities 选择自己的 Apple Team；必要时改为自己可用的 bundle identifier。
4. 连接 iPhone，选择真机运行。或由有资格的开发者签名后走 TestFlight。网页刷新不能安装原生版本。

## 实现
- PhotoKit readWrite 是 Apple 的读取授权级别；代码没有照片修改请求。
- 只枚举授权的 PHAsset 元数据，按拍摄时间排列，按需请求缩略图和预览，禁止 PhotoKit 网络下载。
- 只在 UserDefaults 保存自动同步开关；不写照片文件、不上传、不接云盘。
- 监听系统相册变化，回到前台重新读取。部分授权不冒充完整授权。
- 系统可能缓存照片；iCloud-only 项目可以显示占位，绝不自动下载；照片数量包括授权的 iCloud 项目。
- 退出关联清空内存数据，不撤销系统权限；可在系统设置撤销权限。

## 真机验收（尚未执行）
- 初次授权、拒绝、部分授权、完整授权、设置撤销。
- 飞行模式查看本机照片；iCloud-only 照片不自动下载。
- 新拍一张、系统相册删除一张，前台/返回应用自动刷新。
- 关闭并重新打开，关联开关保留；关闭同步后不再枚举。
- 用 Xcode Instruments 检查网络与磁盘；确保没有照片上传或原件副本。
- 本分支未做 Xcode 编译及 Apple 真机签名验证，不应标为已上线。
