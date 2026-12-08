const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

const pagesDir = path.join(__dirname, 'src', 'pages');

walkDir(pagesDir, (filePath) => {
  if (!filePath.endsWith('.tsx')) return;
  let content = fs.readFileSync(filePath, 'utf-8');

  // Skip if already has AdminLayout or doesn't have header
  if (content.includes('AdminLayout') || !content.includes('<header')) return;

  // Find header and breadcrumb text
  const headerRegex = /<header[\s\S]*?<BreadcrumbPage>(.*?)<\/BreadcrumbPage>[\s\S]*?<\/header>/;
  const headerMatch = content.match(headerRegex);

  if (!headerMatch) return;

  const title = headerMatch[1];
  const headerFull = headerMatch[0];

  // Look for the main container after the header
  // It's usually <div className="..."> or <main className="...">
  const contentStartIdx = content.indexOf(headerFull) + headerFull.length;
  const remainingContent = content.slice(contentStartIdx);

  // Find the next opening tag
  const nextTagRegex = /^\s*<(div|main)([^>]*)>/;
  const nextTagMatch = remainingContent.match(nextTagRegex);

  if (!nextTagMatch) return;

  const containerTag = nextTagMatch[1];
  const containerAttrs = nextTagMatch[2];
  
  // Extract className
  let contentClassName = '';
  const classNameMatch = containerAttrs.match(/className="([^"]+)"/);
  if (classNameMatch) {
    contentClassName = classNameMatch[1];
  }

  // Remove padding, flex-1, overflow-y-auto from contentClassName since AdminLayout handles it
  let cleanClassName = contentClassName
    .replace(/\bflex-1\b/g, '')
    .replace(/\boverflow-y-auto\b/g, '')
    .replace(/\boverflow-auto\b/g, '')
    .replace(/\bp-4\b/g, '')
    .replace(/\bp-6\b/g, '')
    .replace(/\bmd:p-8\b/g, '')
    .replace(/\bpt-0\b/g, '')
    .replace(/\bpt-6\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // We need to replace the header and the opening tag of the container, and its closing tag.
  // This is tricky because we need to find the matching closing tag.
  
  // Alternative approach: Just replace the header, and leave the container as is, but wrap inside AdminLayout.
  // Wait, AdminLayout already provides a container. If we leave the inner container, it's fine, just double containers.
  // To be clean, let's just do:
  // <AdminLayout title={title}>
  //   <div className={cleanedClass}> ... </div>
  // </AdminLayout>

  // Let's replace the <header> block entirely
  let newContent = content.replace(headerRegex, `<AdminLayout title="${title}">`);

  // We need to find the closing </> or </div> or </ProtectedPage> that matched the wrapper around header.
  // Wait, many pages have:
  // <>
  //   <header>...</header>
  //   <div>...</div>
  // </>
  
  // Let's use a simpler regex replacement: Replace the <header...>...</header> with <AdminLayout title="...">
  // And we need to add the closing </AdminLayout>. Where? Right before the closing fragment </> or </ProtectedPage>
  // This is very risky with regex.

});
