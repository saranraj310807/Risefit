const fs = require('fs');
const path = require('path');

// Fix paths in dist/index.html for GitHub Pages subdirectory deployment
const indexHtmlPath = path.join(__dirname, 'dist', 'index.html');

let content = fs.readFileSync(indexHtmlPath, 'utf8');

// Replace absolute paths with relative paths
content = content.replace(/href="\/favicon\.ico"/g, 'href="./favicon.ico"');
content = content.replace(/src="\/_expo\//g, 'src="./_expo/');
content = content.replace(/href="\/_expo\//g, 'href="./_expo/');

fs.writeFileSync(indexHtmlPath, content, 'utf8');

console.log('✅ Fixed paths in index.html for GitHub Pages subdirectory');
