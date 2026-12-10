import Foundation
import SwiftData

/// Append-only log of what happened to a garment. It powers undo today and the
/// inference layer later ("40 days inside the backpack", "worn 3 times since last wash").
///
/// Place names are snapshotted as strings on purpose: deleting a `Place` must not
/// erase the history of where a garment used to be.
@Model
final class GarmentEvent {
    var id: UUID = UUID()
    var kindRaw: String = GarmentEventKind.moved.rawValue
    var at: Date = Date()
    var fromPlaceName: String?
    var toPlaceName: String?

    var garment: Garment?

    init(kind: GarmentEventKind, garment: Garment?, from: Place? = nil, to: Place? = nil) {
        self.kindRaw = kind.rawValue
        self.garment = garment
        self.at = Date()
        self.fromPlaceName = from?.name
        self.toPlaceName = to?.name
    }
}

enum GarmentEventKind: String, Codable, CaseIterable, Identifiable {
    case moved
    case worn
    case washed

    var id: String { rawValue }

    var label: String {
        switch self {
        case .moved: "Movida"
        case .worn: "Usada"
        case .washed: "Lavada"
        }
    }

    var symbol: String {
        switch self {
        case .moved: "arrow.right"
        case .worn: "figure.walk"
        case .washed: "washer"
        }
    }
}

extension GarmentEvent {
    var kind: GarmentEventKind {
        GarmentEventKind(rawValue: kindRaw) ?? .moved
    }
}

extension Garment {
    /// Moves the garment and writes the event in one place, so history can never drift.
    func move(to place: Place?, in context: ModelContext) {
        let from = self.place
        guard from?.persistentModelID != place?.persistentModelID else { return }

        context.insert(GarmentEvent(kind: .moved, garment: self, from: from, to: place))
        self.place = place
        self.updatedAt = Date()
    }

    func log(_ kind: GarmentEventKind, in context: ModelContext) {
        context.insert(GarmentEvent(kind: kind, garment: self))
    }
}
