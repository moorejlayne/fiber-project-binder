/** The published types do not have this part of the library yet. */
declare module 'pdfkit/output' {
  export const toBlob: (document: PDFKit.PDFDocument) => Promise<Blob>
}
