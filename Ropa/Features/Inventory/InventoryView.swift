import SwiftData
import SwiftUI

enum InventoryScope {
    case all
    case available
    case place(Place)
}

struct InventoryView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Garment.name) private var garments: [Garment]

    let title: String
    let scope: InventoryScope

    @State private var selected: Garment?

    private var filtered: [Garment] {
        switch scope {
        case .all:
            garments
        case .available:
            garments.filter(\.isAvailable)
        case .place(let place):
            garments.filter { $0.place?.isDescendant(of: place) == true }
        }
    }

    private let columns = [GridItem(.adaptive(minimum: 130), spacing: 12)]

    var body: some View {
        ScrollView {
            if filtered.isEmpty {
                ContentUnavailableView(
                    "Sin prendas",
                    systemImage: "hanger",
                    description: Text("Agregá una prenda desde el menú +")
                )
                .padding(.top, 60)
            } else {
                LazyVGrid(columns: columns, spacing: 12) {
                    ForEach(filtered) { garment in
                        Button {
                            selected = garment
                        } label: {
                            GarmentCard(garment: garment)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(16)
            }
        }
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
        .sheet(item: $selected) { garment in
            GarmentDetailView(garment: garment)
        }
    }
}
