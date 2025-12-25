import jsPDF from 'jspdf';
import { PdfSettings, PaperSize, Orientation } from '../types';

// Paper dimensions in mm
const PAPER_DIMENSIONS: Record<PaperSize, { width: number; height: number }> = {
  [PaperSize.A4]: { width: 210, height: 297 },
  [PaperSize.LETTER]: { width: 215.9, height: 279.4 },
  [PaperSize.LEGAL]: { width: 215.9, height: 355.6 },
};

export const generatePreviewCuts = (
  imageWidth: number,
  imageHeight: number,
  settings: PdfSettings
): number[] => {
  const dim = PAPER_DIMENSIONS[settings.paperSize];
  const isPortrait = settings.orientation === Orientation.PORTRAIT;
  
  const pdfPageWidthMm = isPortrait ? dim.width : dim.height;
  const pdfPageHeightMm = isPortrait ? dim.height : dim.width;

  // Effective drawing area in PDF (mm)
  const availablePdfWidth = pdfPageWidthMm - (settings.padding * 2);
  const availablePdfHeight = pdfPageHeightMm - (settings.padding * 2);

  if (availablePdfWidth <= 0 || availablePdfHeight <= 0) return [];

  // Calculate scaling factor: How many pixels per mm?
  const scale = imageWidth / availablePdfWidth;

  // The height of one PDF page in IMAGE PIXELS
  const pageHeightInImagePixels = availablePdfHeight * scale;
  
  const overlap = settings.overlapPx;

  const cuts: number[] = [];
  
  // Logic Fix: 
  // First page should be full height.
  // Subsequent pages start 'overlap' pixels before the previous cut.
  // Ideally: Cut[i] = Cut[i-1] + (PageHeight - Overlap)
  
  let currentY = pageHeightInImagePixels;

  // While we haven't reached the bottom
  while (currentY < imageHeight) {
    cuts.push(Math.floor(currentY));
    // Move down by full page height minus the overlap
    // because the next page effectively starts 'overlap' px earlier
    currentY += (pageHeightInImagePixels - overlap);
  }
  
  return cuts;
};

export const generatePdf = async (
  imageSrc: string,
  settings: PdfSettings,
  customCuts: number[] // Accepted cuts from state
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      try {
        const dim = PAPER_DIMENSIONS[settings.paperSize];
        const isPortrait = settings.orientation === Orientation.PORTRAIT;
        const pdfPageWidthMm = isPortrait ? dim.width : dim.height;
        // const pdfPageHeightMm = isPortrait ? dim.height : dim.width;

        const pdf = new jsPDF({
          orientation: settings.orientation,
          unit: 'mm',
          format: settings.paperSize.toLowerCase(),
        });

        const availablePdfWidth = pdfPageWidthMm - (settings.padding * 2);
        
        const scale = img.width / availablePdfWidth;
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context');

        canvas.width = img.width;

        // Create a full list of start/end points
        const allPoints = [0, ...customCuts, img.height];

        for (let i = 0; i < allPoints.length - 1; i++) {
          let yStart = allPoints[i];
          const yEnd = allPoints[i+1];
          
          // Apply overlap adjustment for all pages except the first one
          // The page should start 'overlap' pixels before the previous cut point
          if (i > 0) {
            yStart = Math.max(0, yStart - settings.overlapPx);
          }

          const sliceHeight = yEnd - yStart;

          if (sliceHeight <= 0) continue;

          if (i > 0) {
            pdf.addPage();
          }

          canvas.height = sliceHeight;
          
          // Clear and Draw portion
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(
            img, 
            0, yStart, img.width, sliceHeight, // Source
            0, 0, canvas.width, sliceHeight      // Dest
          );

          const imgData = canvas.toDataURL('image/jpeg', settings.quality);

          // Calculate dimensions to put on PDF
          // The width is fixed to availablePdfWidth
          // The height preserves aspect ratio relative to width
          const pdfImgHeight = sliceHeight / scale;

          pdf.addImage(
            imgData, 
            'JPEG', 
            settings.padding, 
            settings.padding, 
            availablePdfWidth, 
            pdfImgHeight
          );
        }

        pdf.save('split_document.pdf');
        resolve();
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = reject;
  });
};