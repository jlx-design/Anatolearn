import * as React from "react"

// Plain, dependency-free image. (The Base44 version resized images through the Wix
// media CDN; on GitHub Pages images are served as they are.)
const Image = React.forwardRef(
  ({ src, fittingType = "fill", originWidth, originHeight, focalPointX, focalPointY, quality, onError, style, ...props }, ref) => {
    const [failed, setFailed] = React.useState(false)
    React.useEffect(() => setFailed(false), [src])
    if (!src || failed) {
      return (
        <span
          ref={ref}
          role="img"
          aria-label={props.alt || "Image unavailable"}
          className={`${props.className || ""} inline-block bg-muted`}
          style={style}
        />
      )
    }
    return (
      <img
        ref={ref}
        src={src}
        loading={props.loading || "lazy"}
        decoding="async"
        style={{ objectFit: fittingType === "fit" ? "contain" : undefined, ...style }}
        onError={(event) => {
          setFailed(true)
          onError?.(event)
        }}
        {...props}
      />
    )
  }
)
Image.displayName = "Image"

export { Image }
