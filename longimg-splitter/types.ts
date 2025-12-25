export enum PaperSize {
  A4 = 'A4',
  LETTER = 'LETTER',
  LEGAL = 'LEGAL',
}

export enum Orientation {
  PORTRAIT = 'portrait',
  LANDSCAPE = 'landscape',
}

export interface PdfSettings {
  paperSize: PaperSize;
  orientation: Orientation;
  overlapPx: number; // Pixels of overlap between pages to prevent text cutting
  padding: number; // Padding around the image in the PDF (mm)
  quality: number; // 0 to 1 for JPEG quality
}

export interface ProcessedPage {
  dataUrl: string;
  width: number;
  height: number;
  pageNumber: number;
}
