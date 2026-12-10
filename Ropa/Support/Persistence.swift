import Foundation
import SwiftData

/// CloudKit sync is the default. If it cannot be configured (no signing, no entitlement,
/// no iCloud account) the store falls back to a local-only container so the app still runs.
enum Persistence {
    static let schema = Schema([
        Garment.self,
        Place.self,
        GarmentEvent.self
    ])

    static func makeContainer() -> ModelContainer {
        let cloud = ModelConfiguration(schema: schema, cloudKitDatabase: .automatic)
        if let container = try? ModelContainer(for: schema, configurations: [cloud]) {
            return container
        }

        let local = ModelConfiguration(schema: schema, cloudKitDatabase: .none)
        do {
            return try ModelContainer(for: schema, configurations: [local])
        } catch {
            fatalError("No se pudo crear el ModelContainer: \(error)")
        }
    }
}
