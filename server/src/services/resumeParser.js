import { PDFParse } from 'pdf-parse';

/**
 * Extracts raw textual content from an uploaded PDF resume buffer
 * @param {Buffer} buffer - Raw file buffer from Multer
 * @returns {Promise<string>} - Extracted sanitized text
 */
export async function extractTextFromPDF(buffer) {
  if (!buffer || buffer.length === 0) {
    throw new Error('PDF file buffer is empty or missing.');
  }

  let parser = null;
  try {
    parser = new PDFParse({ data: buffer });
    await parser.load();
    const result = await parser.getText();
    await parser.destroy();

    // pdf-parse v2 returns { pages, text, total }, v1 returned string
    const rawText = typeof result === 'string' ? result : (result?.text || '');

    // Clean up excessive whitespace, carriage returns, and control characters
    const sanitizedText = (rawText || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\t/g, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (!sanitizedText || sanitizedText.length < 20) {
      throw new Error(
        'Could not extract readable text from this PDF. The document may be scanned, image-only, or password protected.'
      );
    }

    return sanitizedText;
  } catch (error) {
    if (parser && typeof parser.destroy === 'function') {
      try {
        await parser.destroy();
      } catch {}
    }
    console.error('[ResumeParser Error]', error.message);
    throw new Error(`PDF Parsing failed: ${error.message}`);
  }
}

export default extractTextFromPDF;
