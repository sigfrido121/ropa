import Foundation
import UIKit

enum ImageSize: String, CaseIterable {
    case master
    case preview
    case thumb

    /// Longest edge in pixels.
    var maxPixel: CGFloat {
        switch self {
        case .master: 2048
        case .preview: 1024
        case .thumb: 300
        }
    }
}

/// Garment images live on disk, never as blobs in the database. Three sizes per image:
/// master (source of truth), preview (detail view) and thumb (grids).
actor ImageStore {
    static let shared = ImageStore()

    private let folder: URL

    init() {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        folder = base.appending(path: "Images", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    }

    /// Stores all three resolutions and returns the file identifier to keep in `Garment.photoFileName`.
    func save(_ image: UIImage) throws -> String {
        let fileID = UUID().uuidString
        for size in ImageSize.allCases {
            guard let resized = Self.resize(image, maxPixel: size.maxPixel) else { continue }
            let data = size == .thumb
                ? resized.jpegData(compressionQuality: 0.85)
                : resized.pngData()
            guard let data else { continue }
            try data.write(to: url(fileID, size: size), options: .atomic)
        }
        return fileID
    }

    func url(_ fileID: String, size: ImageSize) -> URL {
        folder.appending(path: "\(fileID)_\(size.rawValue).\(size == .thumb ? "jpg" : "png")")
    }

    func delete(_ fileID: String) {
        for size in ImageSize.allCases {
            try? FileManager.default.removeItem(at: url(fileID, size: size))
        }
    }

    private static func resize(_ image: UIImage, maxPixel: CGFloat) -> UIImage? {
        let longest = max(image.size.width, image.size.height)
        guard longest > maxPixel else { return image }

        let scale = maxPixel / longest
        let target = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let format = UIGraphicsImageRendererFormat.default()
        format.scale = 1
        format.opaque = false

        return UIGraphicsImageRenderer(size: target, format: format).image { _ in
            image.draw(in: CGRect(origin: .zero, size: target))
        }
    }
}
