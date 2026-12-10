import Foundation
import SwiftData

@Model
final class Garment {
    var id: UUID = UUID()
    var name: String = ""
    var categoryRaw: String = GarmentCategory.top.rawValue
    var colorHex: String = "#8E8E93"
    var photoFileName: String = ""
    var stateRaw: String = GarmentState.clean.rawValue
    var wearsSinceWash: Int = 0
    var wearsBeforeWash: Int = 1
    var lastWornAt: Date?
    var createdAt: Date = Date()
    var updatedAt: Date = Date()

    var place: Place?

    @Relationship(deleteRule: .cascade, inverse: \GarmentEvent.garment)
    var events: [GarmentEvent] = []

    init(
        name: String,
        category: GarmentCategory = .top,
        colorHex: String = "#8E8E93",
        photoFileName: String = "",
        place: Place? = nil
    ) {
        self.name = name
        self.categoryRaw = category.rawValue
        self.colorHex = colorHex
        self.photoFileName = photoFileName
        self.place = place
        self.wearsBeforeWash = category.defaultWearsBeforeWash
    }
}

enum GarmentCategory: String, Codable, CaseIterable, Identifiable {
    case top
    case bottom
    case dress
    case outerwear
    case shoes
    case accessory

    var id: String { rawValue }

    var label: String {
        switch self {
        case .top: "Parte de arriba"
        case .bottom: "Parte de abajo"
        case .dress: "Vestido"
        case .outerwear: "Abrigo"
        case .shoes: "Calzado"
        case .accessory: "Accesorio"
        }
    }

    var symbol: String {
        switch self {
        case .top: "tshirt"
        case .bottom: "figure.walk"
        case .dress: "figure.dress.line.vertical.figure"
        case .outerwear: "coat"
        case .shoes: "shoe"
        case .accessory: "bag"
        }
    }

    /// How many wears this kind of garment tolerates before it is likely dirty.
    var defaultWearsBeforeWash: Int {
        switch self {
        case .top: 1
        case .bottom: 3
        case .dress: 1
        case .outerwear: 10
        case .shoes: 20
        case .accessory: 30
        }
    }
}

enum GarmentState: String, Codable, CaseIterable, Identifiable {
    case clean
    case probablyDirty
    case dirty
    case washing
    case dryCleaner
    case lent

    var id: String { rawValue }

    var label: String {
        switch self {
        case .clean: "Limpia"
        case .probablyDirty: "Probablemente sucia"
        case .dirty: "Sucia"
        case .washing: "En lavado"
        case .dryCleaner: "En tintorería"
        case .lent: "Prestada"
        }
    }

    var isUsable: Bool {
        self == .clean
    }

    var symbol: String {
        switch self {
        case .clean: "checkmark.circle.fill"
        case .probablyDirty: "questionmark.circle"
        case .dirty: "exclamationmark.circle"
        case .washing: "washer"
        case .dryCleaner: "sparkles"
        case .lent: "person.2"
        }
    }
}

extension Garment {
    var category: GarmentCategory {
        get { GarmentCategory(rawValue: categoryRaw) ?? .top }
        set { categoryRaw = newValue.rawValue }
    }

    var state: GarmentState {
        get { GarmentState(rawValue: stateRaw) ?? .clean }
        set { stateRaw = newValue.rawValue }
    }

    var isAvailable: Bool {
        state.isUsable
    }

    /// Records a wear. Suggests (never asserts) that the garment is probably dirty
    /// once it reaches its wear budget.
    func recordWear() {
        let now = Date()
        lastWornAt = now
        wearsSinceWash += 1
        updatedAt = now

        if state == .clean && wearsSinceWash >= wearsBeforeWash {
            state = .probablyDirty
        }
    }

    func recordWash() {
        wearsSinceWash = 0
        state = .clean
        updatedAt = Date()
    }
}
