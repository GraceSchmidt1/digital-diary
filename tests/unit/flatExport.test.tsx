import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageRenderer } from "@/components/diary/PageRenderer";
import type { Page, PageItem } from "@/lib/schema";
import { PRESETS } from "@/lib/theme/presets";

const t = "2026-12-01T00:00:00.000Z";
const page: Page = {
  id: crypto.randomUUID(),
  diaryId: crypto.randomUUID(),
  position: 0,
  background: null,
  createdAt: t,
  updatedAt: t,
};
const imageId = crypto.randomUUID();
const photo: PageItem = {
  id: crypto.randomUUID(),
  pageId: page.id,
  type: "photo",
  x: 0.1,
  y: 0.1,
  w: 0.5,
  h: 0.4,
  rotation: 0,
  z: 1,
  props: {
    imageId,
    frameId: "clean",
    crop: { x: 0.5, y: 0.5, scale: 1 },
    flipped: true,
    back: { note: "secret back note" },
  },
  createdAt: t,
  updatedAt: t,
};

const render = (flat: boolean) =>
  renderToStaticMarkup(
    <PageRenderer
      page={page}
      items={[photo]}
      theme={PRESETS.kraft.theme}
      pageSize="a5"
      images={{ [imageId]: { url: "blob:photo", width: 10, height: 10 } }}
      flat={flat}
    />,
  );

describe("flat rendering (export)", () => {
  it("draws only the picture side of a flipped photo, with no 3D", () => {
    const html = render(true);
    expect(html).toContain('src="blob:photo"');
    expect(html).not.toContain(">secret back note<");
    expect(html).not.toContain("rotateY");
  });

  it("keeps the two-sided card on screen, and isolates the page's layers", () => {
    const html = render(false);
    expect(html).toContain(">secret back note<");
    expect(html).toContain("isolation:isolate");
  });
});

describe("empty slots", () => {
  const slot: PageItem = {
    ...photo,
    id: crypto.randomUUID(),
    type: "slot",
    props: {},
  };
  const html = (flat: boolean) =>
    renderToStaticMarkup(
      <PageRenderer
        page={page}
        items={[slot]}
        theme={PRESETS.kraft.theme}
        pageSize="a5"
        images={{}}
        flat={flat}
      />,
    );

  it("show in the app but are left out of exports", () => {
    expect(html(false)).toContain("Add photo");
    expect(html(true)).not.toContain("Add photo");
  });
});
