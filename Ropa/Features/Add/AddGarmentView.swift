import PhotosUI
import SwiftData
import SwiftUI

struct AddGarmentView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context

    let places: [Place]

    @State private var pickerItem: PhotosPickerItem?
    @State private var preview: UIImage?
    @State private var name = ""
    @State private var category: GarmentCategory = .top
    @State private var place: Place?
    @State private var isDirty = false
    @State private var isProcessing = false
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                Section("Foto") {
                    PhotosPicker(selection: $pickerItem, matching: .images) {
                        HStack {
                            if let preview {
                                Image(uiImage: preview)
                                    .resizable()
                                    .scaledToFill()
                                    .frame(width: 72, height: 72)
                                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            } else {
                                RoundedRectangle(cornerRadius: 10, style: .continuous)
                                    .fill(.quaternary)
                                    .frame(width: 72, height: 72)
                                    .overlay(Image(systemName: "photo").foregroundStyle(.secondary))
                            }
                            Text(preview == nil ? "Elegir foto" : "Cambiar foto")
                        }
                    }
                    .onChange(of: pickerItem) { _, newValue in
                        Task { await loadPreview(newValue) }
                    }
                }

                Section("Prenda") {
                    TextField("Nombre", text: $name)
                    Picker("Categoría", selection: $category) {
                        ForEach(GarmentCategory.allCases) { category in
                            Label(category.label, systemImage: category.symbol).tag(category)
                        }
                    }
                    Toggle("Está sucia", isOn: $isDirty)
                }

                Section("Dónde está") {
                    Picker("Lugar", selection: placeBinding) {
                        Text("Sin lugar").tag(Place?.none)
                        ForEach(places) { place in
                            Text(place.path).tag(Place?.some(place))
                        }
                    }
                }

                if let errorMessage {
                    Section {
                        Text(errorMessage).foregroundStyle(.red).font(.footnote)
                    }
                }
            }
            .navigationTitle("Nueva prenda")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Guardar") {
                        Task { await save() }
                    }
                    .disabled(isProcessing || preview == nil)
                    .overlay { if isProcessing { ProgressView() } }
                }
            }
        }
    }

    private var placeBinding: Binding<Place?> {
        Binding(get: { place }, set: { place = $0 })
    }

    private func loadPreview(_ item: PhotosPickerItem?) async {
        guard let item else { return }
        guard let data = try? await item.loadTransferable(type: Data.self),
              let image = UIImage(data: data) else {
            errorMessage = "No se pudo leer la foto."
            return
        }
        preview = image
        errorMessage = nil
    }

    private func save() async {
        guard let preview else { return }
        isProcessing = true
        defer { isProcessing = false }

        // Cosmetic only: if the cutout fails we keep the original photo.
        let cut = await GarmentCutter.cutout(from: preview) ?? preview

        do {
            let fileID = try await ImageStore.shared.save(cut)
            let garment = Garment(
                name: name.isEmpty ? category.label : name,
                category: category,
                photoFileName: fileID,
                place: place
            )
            if isDirty {
                garment.state = .dirty
                garment.wearsSinceWash = garment.wearsBeforeWash
            }
            context.insert(garment)
            context.insert(GarmentEvent(kind: .moved, garment: garment, from: nil, to: place))
            try context.save()
            dismiss()
        } catch {
            errorMessage = "No se pudo guardar la imagen: \(error.localizedDescription)"
        }
    }
}
