import CoreImage
import UIKit
import Vision

/// Cuts the garment out of a photo using Vision's on-device foreground segmentation.
///
/// Deliberately best-effort: the cutout is cosmetic. If Vision fails or returns nothing
/// useful, the caller keeps the original photo so adding a garment is never blocked.
enum GarmentCutter {
    static func cutout(from image: UIImage) async -> UIImage? {
        guard let cgImage = image.cgImage else { return nil }

        let handler = ImageRequestHandler(cgImage: cgImage)
        let request = GenerateForegroundInstanceMaskRequest()

        guard let observation = try? await handler.perform(request) else { return nil }

        // Index 0 is the background; `allInstances` covers every foreground subject.
        let instances = observation.allInstances
        guard !instances.isEmpty else { return nil }

        guard let buffer = try? observation.generateMaskedImage(
            for: instances,
            imageFrom: handler,
            croppedToInstancesExtent: true
        ) else { return nil }

        let ciImage = CIImage(cvPixelBuffer: buffer)
        guard let output = CIContext().createCGImage(ciImage, from: ciImage.extent) else { return nil }

        return UIImage(cgImage: output)
    }
}
