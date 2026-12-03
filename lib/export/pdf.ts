import { jsPDF } from "jspdf";
import type { PageSize } from "@/lib/schema";
import { PAGE_ASPECT } from "@/lib/theme/tokens";

/** PDF page width in mm for each diary page size; height follows the page's aspect ratio. */
const PDF_WIDTH_MM: Record<PageSize, number> = {
  a5: 148,
  square: 148,
  landscape: 210,
  pocket: 110,
};

export function pdfPageSize(pageSize: PageSize): {
  width: number;
  height: number;
} {
  const width = PDF_WIDTH_MM[pageSize];
  return { width, height: width / PAGE_ASPECT[pageSize] };
}

/** One PDF page per image (JPEG data URLs of rendered diary pages), at the diary's page shape. */
export function buildPdf(pageImages: string[], pageSize: PageSize): jsPDF {
  const { width, height } = pdfPageSize(pageSize);
  const format: [number, number] = [width, height];
  const orientation = width > height ? "landscape" : "portrait";
  const pdf = new jsPDF({ unit: "mm", format, orientation, compress: true });
  pageImages.forEach((image, i) => {
    if (i > 0) pdf.addPage(format, orientation);
    pdf.addImage(image, "JPEG", 0, 0, width, height);
  });
  return pdf;
}
