import { mdToPdf } from 'md-to-pdf';
import fs from 'fs';

async function convertMarkdownToPdf(mdFile) {
  try {
    console.log(`Converting ${mdFile} to PDF...`);
    
    const pdfPath = mdFile.replace('.md', '.pdf');
    
    const pdf = await mdToPdf(
      { path: mdFile },
      {
        dest: pdfPath,
        launch_options: {
          executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/nix/store/$(ls /nix/store/ | grep chromium | head -1)/bin/chromium',
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu'
          ]
        },
        pdf_options: {
          format: 'A4',
          margin: {
            top: '20mm',
            right: '20mm',
            bottom: '20mm',
            left: '20mm'
          },
          printBackground: true,
          displayHeaderFooter: false
        },
        stylesheet: `
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            font-size: 11pt;
            line-height: 1.6;
            color: #333;
          }
          h1 {
            color: #2563eb;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 10px;
            margin-top: 30px;
            font-size: 28pt;
          }
          h2 {
            color: #1e40af;
            border-bottom: 2px solid #93c5fd;
            padding-bottom: 8px;
            margin-top: 25px;
            font-size: 20pt;
          }
          h3 {
            color: #1e3a8a;
            margin-top: 20px;
            font-size: 16pt;
          }
          h4 {
            color: #1e40af;
            margin-top: 15px;
            font-size: 14pt;
          }
          code {
            background-color: #f3f4f6;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
            font-size: 10pt;
          }
          pre {
            background-color: #1e293b;
            color: #e2e8f0;
            padding: 15px;
            border-radius: 5px;
            overflow-x: auto;
            font-size: 9pt;
            page-break-inside: avoid;
          }
          pre code {
            background-color: transparent;
            color: #e2e8f0;
            padding: 0;
          }
          blockquote {
            border-left: 4px solid #2563eb;
            padding-left: 15px;
            color: #4b5563;
            font-style: italic;
            margin: 20px 0;
          }
          table {
            border-collapse: collapse;
            width: 100%;
            margin: 20px 0;
            page-break-inside: avoid;
          }
          th, td {
            border: 1px solid #d1d5db;
            padding: 10px;
            text-align: left;
          }
          th {
            background-color: #2563eb;
            color: white;
            font-weight: bold;
          }
          tr:nth-child(even) {
            background-color: #f9fafb;
          }
          ul, ol {
            margin: 15px 0;
            padding-left: 30px;
          }
          li {
            margin: 8px 0;
          }
          a {
            color: #2563eb;
            text-decoration: none;
          }
          a:hover {
            text-decoration: underline;
          }
          hr {
            border: none;
            border-top: 2px solid #e5e7eb;
            margin: 30px 0;
          }
          img {
            max-width: 100%;
            height: auto;
          }
        `
      }
    );
    
    console.log(`✅ Successfully created ${pdfPath}`);
    return pdfPath;
  } catch (error) {
    console.error(`❌ Error converting ${mdFile}:`, error.message);
    throw error;
  }
}

async function convertAllFiles() {
  const files = [
    'PROJECT_REPORT.md',
    'ARCHITECTURE.md',
    'README.md',
    'replit.md'
  ];
  
  console.log('🚀 Starting PDF conversion for all markdown files...\n');
  
  const results = [];
  for (const file of files) {
    if (fs.existsSync(file)) {
      try {
        const pdfPath = await convertMarkdownToPdf(file);
        results.push({ file, status: 'success', pdfPath });
      } catch (error) {
        results.push({ file, status: 'failed', error: error.message });
      }
    } else {
      console.log(`⚠️  ${file} not found, skipping...`);
      results.push({ file, status: 'skipped', reason: 'file not found' });
    }
  }
  
  console.log('\n📊 Conversion Summary:');
  console.log('═'.repeat(60));
  results.forEach(result => {
    if (result.status === 'success') {
      console.log(`✅ ${result.file} → ${result.pdfPath}`);
    } else if (result.status === 'failed') {
      console.log(`❌ ${result.file} - Failed: ${result.error}`);
    } else {
      console.log(`⚠️  ${result.file} - Skipped: ${result.reason}`);
    }
  });
  console.log('═'.repeat(60));
  
  const successCount = results.filter(r => r.status === 'success').length;
  console.log(`\n✨ Conversion complete! ${successCount}/${files.length} files converted successfully.`);
}

convertAllFiles().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
