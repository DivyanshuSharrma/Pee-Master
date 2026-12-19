export interface ViewportMetrics {
  readonly width: number;
  readonly height: number;
  readonly aspectRatio: number;
  readonly isLandscape: boolean;
  readonly scale: number;
  readonly renderedWidth: number;
  readonly renderedHeight: number;
  readonly horizontalMargin: number;
  readonly verticalMargin: number;
}

/**
 * Computes landscape-first FIT scaling metrics for a given viewport size against
 * the 16:9 reference canvas without stretching or clipping critical controls.
 */
export function computeLandscapeViewport(
  viewportWidth: number,
  viewportHeight: number,
  referenceWidth: number,
  referenceHeight: number
): ViewportMetrics {
  if (
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    !Number.isFinite(referenceWidth) ||
    !Number.isFinite(referenceHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0 ||
    referenceWidth <= 0 ||
    referenceHeight <= 0
  ) {
    throw new RangeError('Viewport and reference dimensions must be finite positive numbers.');
  }

  const scale = Math.min(viewportWidth / referenceWidth, viewportHeight / referenceHeight);
  const renderedWidth = referenceWidth * scale;
  const renderedHeight = referenceHeight * scale;

  return {
    width: viewportWidth,
    height: viewportHeight,
    aspectRatio: viewportWidth / viewportHeight,
    isLandscape: viewportWidth >= viewportHeight,
    scale,
    renderedWidth,
    renderedHeight,
    horizontalMargin: Math.max(0, (viewportWidth - renderedWidth) / 2),
    verticalMargin: Math.max(0, (viewportHeight - renderedHeight) / 2)
  };
}
