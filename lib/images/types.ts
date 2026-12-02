/** A loaded image, ready to render. */
export interface ImageInfo {
  /** Object URL of the display-size JPEG. */
  url: string;
  width: number;
  height: number;
  /** A sample-diary stand-in that tapping replaces with a real photo. */
  placeholder?: boolean;
}

/** imageId → loaded image */
export type ImageMap = Record<string, ImageInfo>;
