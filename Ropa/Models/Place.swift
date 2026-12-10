import Foundation
import SwiftData

/// A physical place where garments can be. Moveable places (backpack, suitcase) can be
/// nested inside other places, so relocating the container relocates everything inside it.
@Model
final class Place {
    var id: UUID = UUID()
    var name: String = ""
    var kindRaw: String = PlaceKind.fixed.rawValue
    var createdAt: Date = Date()

    var parent: Place?

    @Relationship(deleteRule: .nullify, inverse: \Place.children)
    var children: [Place] = []

    @Relationship(deleteRule: .nullify, inverse: \Garment.place)
    var garments: [Garment] = []

    init(name: String, kind: PlaceKind = .fixed, parent: Place? = nil) {
        self.name = name
        self.kindRaw = kind.rawValue
        self.parent = parent
    }
}

enum PlaceKind: String, Codable, CaseIterable, Identifiable {
    case fixed
    case moveable

    var id: String { rawValue }

    var label: String {
        switch self {
        case .fixed: "Lugar fijo"
        case .moveable: "Contenedor"
        }
    }
}

extension Place {
    var kind: PlaceKind {
        get { PlaceKind(rawValue: kindRaw) ?? .fixed }
        set { kindRaw = newValue.rawValue }
    }

    /// True when `self` is `ancestor` or lives somewhere inside it.
    func isDescendant(of ancestor: Place) -> Bool {
        var node: Place? = self
        while let current = node {
            if current.persistentModelID == ancestor.persistentModelID { return true }
            node = current.parent
        }
        return false
    }

    var path: String {
        var names: [String] = []
        var node: Place? = self
        while let current = node {
            names.append(current.name)
            node = current.parent
        }
        return names.reversed().joined(separator: " › ")
    }
}
