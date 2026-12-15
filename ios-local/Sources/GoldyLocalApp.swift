import SwiftUI
import Photos
import UIKit

@main
struct GoldyLocalApp: App {
    var body: some Scene {
        WindowGroup {
            TabView {
                LocalAlbumScreen()
                    .tabItem { Label("本地照片", systemImage: "photo.on.rectangle") }
                NavigationStack {
                    VStack(spacing: 16) {
                        Image(systemName: "icloud").font(.system(size: 44))
                        Text("网络照片").font(.title2.bold())
                        Text("云端照片与主动上传功能暂未接入。\n本地同步不会触发上传。")
                            .multilineTextAlignment(.center).foregroundColor(.secondary)
                    }.padding().navigationTitle("网络照片")
                }.tabItem { Label("网络照片", systemImage: "icloud") }
            }
        }
    }
}

final class LocalAlbum: NSObject, ObservableObject, PHPhotoLibraryChangeObserver {
    @Published private(set) var status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
    @Published private(set) var assets: [PHAsset] = []
    @Published private(set) var enabled = UserDefaults.standard.bool(forKey: "goldy.drive.local.enabled")
    @Published private(set) var loading = false
    private var observing = false

    override init() {
        super.init()
        refresh()
    }

    deinit {
        if observing { PHPhotoLibrary.shared().unregisterChangeObserver(self) }
    }

    var permitted: Bool { status == .authorized || status == .limited }

    func connect() {
        guard !loading else { return }
        status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        if status == .notDetermined {
            loading = true
            PHPhotoLibrary.requestAuthorization(for: .readWrite) { [weak self] _ in
                DispatchQueue.main.async {
                    guard let self = self else { return }
                    self.loading = false
                    self.status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
                    self.setEnabled(self.permitted)
                }
            }
        } else if permitted {
            setEnabled(true)
        } else {
            refresh()
        }
    }

    func disconnect() { setEnabled(false) }

    private func setEnabled(_ value: Bool) {
        enabled = value
        UserDefaults.standard.set(value, forKey: "goldy.drive.local.enabled")
        refresh()
    }

    func refresh() {
        status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        guard enabled && permitted else {
            if observing {
                PHPhotoLibrary.shared().unregisterChangeObserver(self)
                observing = false
            }
            assets = []
            return
        }
        if !observing {
            PHPhotoLibrary.shared().register(self)
            observing = true
        }
        let options = PHFetchOptions()
        options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        let result = PHAsset.fetchAssets(with: .image, options: options)
        var next: [PHAsset] = []
        next.reserveCapacity(result.count)
        result.enumerateObjects { asset, _, _ in next.append(asset) }
        assets = next
    }

    func photoLibraryDidChange(_ changeInstance: PHChange) {
        DispatchQueue.main.async { [weak self] in self?.refresh() }
    }
}

struct LocalPhoto: View {
    let asset: PHAsset
    let full: Bool
    @State private var image: UIImage?
    @State private var request: PHImageRequestID = PHInvalidImageRequestID
    @State private var generation = UUID()
    @State private var unavailable = false
    private static let manager = PHCachingImageManager()

    var body: some View {
        ZStack {
            Color(uiColor: .secondarySystemBackground)
            if let image = image {
                if full {
                    Image(uiImage: image).resizable().scaledToFit()
                } else {
                    Image(uiImage: image).resizable().scaledToFill()
                }
            } else if unavailable {
                VStack(spacing: 4) {
                    Image(systemName: "photo")
                    if full { Text("照片未保存在本机或暂不可读取").font(.caption) }
                }
                .foregroundColor(.secondary)
            } else {
                ProgressView()
            }
        }
        .clipped()
        .onAppear(perform: load)
        .onDisappear(perform: cancel)
    }

    private func cancel() {
        generation = UUID()
        if request != PHInvalidImageRequestID {
            Self.manager.cancelImageRequest(request)
            request = PHInvalidImageRequestID
        }
        image = nil
        unavailable = false
    }

    private func load() {
        cancel()
        let ticket = generation
        let options = PHImageRequestOptions()
        options.isNetworkAccessAllowed = false
        options.deliveryMode = full ? .highQualityFormat : .opportunistic
        options.resizeMode = .fast
        let edge: CGFloat = full ? 2048 : 400
        request = Self.manager.requestImage(for: asset,
            targetSize: CGSize(width: edge, height: edge),
            contentMode: full ? .aspectFit : .aspectFill,
            options: options) { result, info in
                DispatchQueue.main.async {
                    guard ticket == generation else { return }
                    if (info?[PHImageCancelledKey] as? Bool) == true { return }
                    if let result = result { image = result }
                    if (info?[PHImageResultIsDegradedKey] as? Bool) != true {
                        unavailable = result == nil && image == nil
                    }
                }
            }
    }
}

private struct PreviewAsset: Identifiable {
    let asset: PHAsset
    var id: String { asset.localIdentifier }
}

struct LocalAlbumScreen: View {
    @StateObject private var album = LocalAlbum()
    @Environment(\.scenePhase) private var scenePhase
    @State private var preview: PreviewAsset?
    private let blue = Color(red: 0.20, green: 0.35, blue: 0.57)
    private let columns = Array(repeating: GridItem(.flexible(), spacing: 3), count: 3)

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    HStack {
                        Image(systemName: "photo.on.rectangle.angled").font(.title2)
                        Text("Goldy Magic Drive").font(.title3.bold())
                        Spacer()
                    }.foregroundColor(blue)
                    VStack(alignment: .leading, spacing: 12) {
                        Label("自动同步本地相册", systemImage: "photo.on.rectangle")
                            .font(.headline)
                        Text("仅本地读取 · 不上传 · 不复制原件")
                            .font(.subheadline).foregroundColor(.secondary)
                        if album.enabled && album.permitted {
                            Label(album.status == .limited ? "已关联 · 仅授权照片" : "已关联系统相册", systemImage: "checkmark.circle.fill")
                                .foregroundColor(.green)
                            Text("已授权照片：\(album.assets.count) 张（含可能仅在 iCloud 的项目）")
                                .font(.subheadline)
                            HStack {
                                Button("立即刷新") { album.refresh() }
                                Spacer()
                                Button("停止同步") { preview = nil; album.disconnect() }
                            }
                        } else {
                            Button {
                                album.connect()
                            } label: {
                                Label(album.loading ? "正在等待授权" : "一键同步本地相册", systemImage: "arrow.triangle.2.circlepath")
                                    .frame(maxWidth: .infinity)
                            }.buttonStyle(.borderedProminent).tint(blue).disabled(album.loading)
                        }
                        if album.status == .limited || album.status == .denied || album.status == .restricted {
                            Text(album.status == .limited ? "当前只允许读取部分照片。可前往系统设置调整权限。" : "无法访问系统相册，请检查 iPhone 的照片权限。")
                                .font(.footnote).foregroundColor(.orange)
                            Button("打开系统设置") {
                                if let url = URL(string: UIApplication.openSettingsURLString) {
                                    UIApplication.shared.open(url)
                                }
                            }
                        }
                        Divider()
                        Label("禁止联网下载 iCloud 原件", systemImage: "lock.shield")
                            .font(.footnote).foregroundColor(blue)
                        Text("本地同步不上传照片，不建立照片文件副本。仅按需在内存中显示；系统可能保留缓存。")
                            .font(.footnote).foregroundColor(.secondary)
                    }
                    .padding(16).frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color(uiColor: .secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18))
                    if album.enabled && album.permitted {
                        if album.assets.isEmpty {
                            Text("暂无已授权照片").foregroundColor(.secondary)
                        } else {
                            LazyVGrid(columns: columns, spacing: 3) {
                                ForEach(album.assets, id: \.localIdentifier) { asset in
                                    Button { preview = PreviewAsset(asset: asset) } label: {
                                        Color.clear.aspectRatio(1, contentMode: .fit)
                                            .overlay { LocalPhoto(asset: asset, full: false) }
                                            .clipped()
                                    }
                                    .buttonStyle(.plain)
                                    .accessibilityLabel("照片")
                                }
                            }
                        }
                    }
                    Link("打开原网页版魔法云盘", destination: URL(string: "https://goldy-apps.github.io/drive/")!)
                        .font(.footnote)
                }.padding(16)
            }
            .background(Color(uiColor: .systemGroupedBackground))
            .navigationTitle("本地相册")
            .navigationBarTitleDisplayMode(.inline)
            .sheet(item: $preview) { item in
                NavigationStack {
                    LocalPhoto(asset: item.asset, full: true)
                        .id(item.id)
                        .navigationTitle("本地查看")
                        .navigationBarTitleDisplayMode(.inline)
                        .toolbar { ToolbarItem(placement: .cancellationAction) {
                            Button("✕") { preview = nil }.foregroundColor(.red)
                        }}
                }
            }
            .onChange(of: scenePhase) { phase in
                if phase == .active { album.refresh() }
            }
            .onChange(of: album.assets.map(\.localIdentifier)) { ids in
                if let item = preview, !ids.contains(item.id) { preview = nil }
            }
        }
    }
}
