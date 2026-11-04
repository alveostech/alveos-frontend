type HoneycombTextureProps = {
  /** The outline of the hexagons, as a colour with its opacity. */
  stroke: string
  /** A CSS mask image: where the texture shows. */
  mask: string
}

// A tile of the pointy-top hex grid (radius 22): one full cell plus the sides of the offset row below it.
const honeycombTile = (stroke: string) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='38.1' height='66'%3E%3Cpath d='M19.05 0 38.1 11V33L19.05 44 0 33V11ZM19.05 44V66' fill='none' stroke='${stroke}'/%3E%3C/svg%3E`

/** A static honeycomb behind the content of an `isolate` box. Decorative. */
export const HoneycombTexture = ({ stroke, mask }: HoneycombTextureProps) => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 -z-10"
    style={{ backgroundImage: `url("${honeycombTile(stroke)}")`, maskImage: mask, WebkitMaskImage: mask }}
  />
)
