import CoreImage
import UIKit

/// Makes one tiny pre-blurred texture per cover and keeps it in memory.
/// No live blur runs in the view tree.
@MainActor
final class AmbientArtCache {
    static let shared = AmbientArtCache()

    private let cache = NSCache<NSURL, UIImage>()
    private var tasks: [URL: Task<UIImage?, Never>] = [:]

    func image(for url: URL) async -> UIImage? {
        if let cached = cache.object(forKey: url as NSURL) { return cached }
        if let running = tasks[url] { return await running.value }

        let task = Task<UIImage?, Never> {
            guard let (data, _) = try? await URLSession.shared.data(from: url),
                  let source = UIImage(data: data) else { return nil }
            return Self.blurred(source)
        }
        tasks[url] = task
        let image = await task.value
        tasks[url] = nil
        if let image { cache.setObject(image, forKey: url as NSURL) }
        return image
    }

    /// Scales the cover down to a 96 px texture, blurs and saturates it.
    /// The caller shows it scaled up, so the soft result needs no further blur.
    private static func blurred(_ source: UIImage) -> UIImage? {
        guard let cgImage = source.cgImage else { return nil }
        let input = CIImage(cgImage: cgImage)
        let extent = input.extent
        guard extent.width > 0, extent.height > 0 else { return nil }
        let scale = 96 / max(extent.width, extent.height)
        let small = input.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
        let output = small
            .clampedToExtent()
            .applyingFilter("CIGaussianBlur", parameters: [kCIInputRadiusKey: 14.0])
            .applyingFilter("CIColorControls", parameters: [
                kCIInputSaturationKey: 1.3,
                kCIInputBrightnessKey: -0.08,
            ])
            .cropped(to: small.extent)
        let context = CIContext()
        guard let blurredCGImage = context.createCGImage(output, from: small.extent) else { return nil }
        return UIImage(cgImage: blurredCGImage)
    }
}
