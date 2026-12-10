import SwiftUI
import UIKit

struct GarmentCard: View {
    let garment: Garment

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            ThumbnailView(fileName: garment.photoFileName)
                .aspectRatio(1, contentMode: .fit)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))

            Text(garment.name)
                .font(.subheadline.weight(.medium))
                .lineLimit(1)

            HStack(spacing: 4) {
                Image(systemName: garment.state.symbol)
                    .font(.caption2)
                Text(garment.place?.name ?? "Sin lugar")
                    .font(.caption2)
                    .lineLimit(1)
            }
            .foregroundStyle(garment.isAvailable ? .secondary : Color.orange)
        }
        .contentShape(Rectangle())
    }
}

struct ThumbnailView: View {
    let fileName: String
    var size: ImageSize = .thumb

    @State private var image: UIImage?

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(.quaternary)
            if let image {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFit()
                    .padding(4)
            } else {
                Image(systemName: "tshirt")
                    .font(.title2)
                    .foregroundStyle(.tertiary)
            }
        }
        .task(id: fileName) {
            image = await ThumbnailCache.shared.image(fileName: fileName, size: size)
        }
    }
}

/// In-memory cache for thumbnails. Disk access happens off the main actor.
final class ThumbnailCache: @unchecked Sendable {
    static let shared = ThumbnailCache()

    private let cache = NSCache<NSString, UIImage>()

    func image(fileName: String, size: ImageSize) async -> UIImage? {
        guard !fileName.isEmpty else { return nil }

        let key = "\(fileName)_\(size.rawValue)" as NSString
        if let hit = cache.object(forKey: key) { return hit }

        let url = await ImageStore.shared.url(fileName, size: size)
        guard let loaded = await Self.load(url) else { return nil }
        cache.setObject(loaded, forKey: key)
        return loaded
    }

    private static func load(_ url: URL) async -> UIImage? {
        await Task.detached(priority: .utility) {
            UIImage(contentsOfFile: url.path(percentEncoded: false))
        }.value
    }
}
