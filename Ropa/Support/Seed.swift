import Foundation
import SwiftData

/// Creates the three places that the product is built around, on first launch only.
enum Seed {
    static func runIfNeeded(_ context: ModelContext) {
        let descriptor = FetchDescriptor<Place>()
        let existing = (try? context.fetchCount(descriptor)) ?? 0
        guard existing == 0 else { return }

        context.insert(Place(name: "Casa"))
        context.insert(Place(name: "Segunda residencia"))
        context.insert(Place(name: "Mochila", kind: .moveable))

        try? context.save()
    }
}
