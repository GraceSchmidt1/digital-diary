import type { ComponentType } from "react";
import {
  ClassicFrame,
  CornersFrame,
  DeckledFrame,
  FilmFrame,
  NoneFrame,
  OrnateFrame,
  PADDING,
  PolaroidFrame,
  StampFrame,
  TapedFrame,
  TornFrame,
  type FrameProps,
} from "./frames";

export interface FrameDef {
  id: keyof typeof PADDING;
  name: string;
  component: ComponentType<FrameProps>;
  /** CSS padding between the frame edge and the photo. */
  defaultPadding: string;
  /** Whether the photo can be flipped to its back (M4). */
  supportsBackside: boolean;
}

const def = (
  id: FrameDef["id"],
  name: string,
  component: FrameDef["component"],
): FrameDef => ({
  id,
  name,
  component,
  defaultPadding: PADDING[id],
  supportsBackside: true,
});

/** All photo frames, in picker order (spec §4.4). */
export const FRAMES: FrameDef[] = [
  def("none", "Clean", NoneFrame),
  def("classic", "Classic", ClassicFrame),
  def("polaroid", "Polaroid", PolaroidFrame),
  def("film", "Film strip", FilmFrame),
  def("stamp", "Postage stamp", StampFrame),
  def("deckled", "Deckled", DeckledFrame),
  def("corners", "Photo corners", CornersFrame),
  def("taped", "Taped", TapedFrame),
  def("torn", "Torn paper", TornFrame),
  def("ornate", "Ornate", OrnateFrame),
];

const byId = new Map(FRAMES.map((f) => [f.id as string, f]));

/** Unknown ids fall back to the clean frame. */
export function getFrame(id: string): FrameDef {
  return byId.get(id) ?? FRAMES[0]!;
}
