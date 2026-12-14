# From notebook to browser

The original notebook is retained in `GoogleMaps_Distance.ipynb`. It uses fixed 640×500 geometry, grayscale palette values and OpenCV Canny edges. For an anchor inside a footprint, it first finds an edge, then filters edge candidates using a directional half-plane. Its reported distance is measured from that first edge, not consistently from the anchor.

The browser demo deliberately changes the measurement to a clear definition: **minimum straight-line distance from the anchor to any eligible target pixel**. It is an adaptation, not an identical port of the Canny pipeline.

1. Compare RGB pixels with the original map palette using Euclidean color distance. Near-white is road; light-gray and pale-cream fills are buildings. Default tolerance is 5 on the RGB 0–255 scale.
2. Label four-connected regions. Discard components with fewer than 30 analysis pixels. Optionally exclude the bottom 5% from analysis while still displaying it, preserving original image attribution.
3. Extract region boundaries. If the anchor is inside an eligible region, return zero. By default, a connected building containing the anchor is excluded from building candidates, so the nearest other feature can be found.
4. Scan eligible boundary pixels for the minimum squared Euclidean distance. For an anchor outside a region, the closest region pixel is on its boundary. Tests compare this search with brute-force enumeration of eligible pixels.

Color alone is not semantic recognition. White areas may not be roads; footprints may connect through anti-aliasing or touch; labels may introduce false regions. Increasing tolerance can merge background and road classes. Other map styles, aerial images and photographs are unsupported unless their palette happens to match. Region counts are connected color components, not verified counts of roads or buildings.

## Units and privacy

Coordinates are `(x, y)`, relative to the top-left of the analysis image. Distances are pixels. Optional meters-per-pixel input multiplies pixel distance and is supplied by the user, not inferred. This is not geographic routing, a setback calculator or a navigation tool.

Uploads support PNG, JPEG and WebP up to 15 MB and 50 megapixels. Images are resized to at most 1,000 pixels per side; coordinates and calibration refer to that resized image. Pixels are transferred to a local browser Web Worker. Files are never uploaded to a server. Sample images are existing project assets, displayed with their embedded Google attribution intact. No live Google Maps API is called, and this project is not affiliated with Google.

Image loading and worker computation have bounded timeouts and retry controls. The demo is hosted as static files; it has no sleeping backend, model downloads, external vision runtime or package dependencies. Optional Google Fonts fall back to system fonts.
