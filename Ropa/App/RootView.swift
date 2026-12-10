import SwiftData
import SwiftUI

struct RootView: View {
    var body: some View {
        NavigationStack {
            PlacesView()
        }
    }
}

struct PlacesView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Place.name) private var places: [Place]
    @Query private var garments: [Garment]

    @State private var isAddingGarment = false
    @State private var newPlaceName = ""
    @State private var isAddingPlace = false

    private var roots: [Place] {
        places.filter { $0.parent == nil }
    }

    private var available: [Garment] {
        garments.filter(\.isAvailable)
    }

    var body: some View {
        List {
            Section("Ahora") {
                NavigationLink {
                    InventoryView(title: "Disponibles", scope: .available)
                } label: {
                    LabeledContent {
                        Text("\(available.count)").foregroundStyle(.secondary)
                    } label: {
                        Label("Disponibles", systemImage: "checkmark.circle")
                    }
                }

                NavigationLink {
                    InventoryView(title: "Todo", scope: .all)
                } label: {
                    LabeledContent {
                        Text("\(garments.count)").foregroundStyle(.secondary)
                    } label: {
                        Label("Todo lo que tengo", systemImage: "square.grid.2x2")
                    }
                }
            }

            Section("Lugares") {
                ForEach(roots) { place in
                    NavigationLink {
                        InventoryView(title: place.name, scope: .place(place))
                    } label: {
                        PlaceRow(place: place)
                    }
                }
                .onDelete(perform: deletePlaces)
            }
        }
        .navigationTitle("Armario")
        .task {
            Seed.runIfNeeded(context)
        }
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Menu {
                    Button {
                        isAddingGarment = true
                    } label: {
                        Label("Agregar prenda", systemImage: "plus.circle")
                    }
                    Button {
                        isAddingPlace = true
                    } label: {
                        Label("Agregar lugar", systemImage: "mappin.and.ellipse")
                    }
                } label: {
                    Image(systemName: "plus")
                }
            }
        }
        .sheet(isPresented: $isAddingGarment) {
            AddGarmentView(places: places)
        }
        .alert("Nuevo lugar", isPresented: $isAddingPlace) {
            TextField("Nombre", text: $newPlaceName)
            Button("Cancelar", role: .cancel) { newPlaceName = "" }
            Button("Crear") { createPlace() }
        } message: {
            Text("Un lugar puede ser fijo (casa) o un contenedor movible (mochila).")
        }
    }

    private func createPlace() {
        let name = newPlaceName.trimmingCharacters(in: .whitespacesAndNewlines)
        newPlaceName = ""
        guard !name.isEmpty else { return }
        context.insert(Place(name: name))
        try? context.save()
    }

    private func deletePlaces(at offsets: IndexSet) {
        for index in offsets {
            context.delete(roots[index])
        }
        try? context.save()
    }
}

private struct PlaceRow: View {
    let place: Place

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(place.name)
            Text(place.kind == .moveable ? "Contenedor" : "Lugar fijo")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
    }
}
