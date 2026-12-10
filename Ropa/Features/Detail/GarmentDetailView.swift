import SwiftData
import SwiftUI

struct GarmentDetailView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context
    @Query(sort: \Place.name) private var places: [Place]

    let garment: Garment

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    ThumbnailView(fileName: garment.photoFileName, size: .preview)
                        .frame(maxWidth: .infinity)
                        .frame(height: 220)
                }

                Section("Dónde está") {
                    Picker("Lugar", selection: placeBinding) {
                        Text("Sin lugar").tag(Place?.none)
                        ForEach(places) { place in
                            Text(place.path).tag(Place?.some(place))
                        }
                    }
                }

                Section("Estado") {
                    Picker("Estado", selection: stateBinding) {
                        ForEach(GarmentState.allCases) { state in
                            Label(state.label, systemImage: state.symbol).tag(state)
                        }
                    }
                    LabeledContent("Usos desde el lavado") {
                        Text("\(garment.wearsSinceWash)/\(garment.wearsBeforeWash)")
                    }
                }

                Section {
                    Button("La usé") {
                        garment.recordWear()
                        garment.log(.worn, in: context)
                        try? context.save()
                    }
                    Button("La lavé") {
                        garment.recordWash()
                        garment.log(.washed, in: context)
                        try? context.save()
                    }
                }
            }
            .navigationTitle(garment.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Listo") { dismiss() }
                }
            }
        }
    }

    private var placeBinding: Binding<Place?> {
        Binding(
            get: { garment.place },
            set: { newValue in
                garment.move(to: newValue, in: context)
                try? context.save()
            }
        )
    }

    private var stateBinding: Binding<GarmentState> {
        Binding(
            get: { garment.state },
            set: { newValue in
                garment.state = newValue
                garment.updatedAt = Date()
                try? context.save()
            }
        )
    }
}
