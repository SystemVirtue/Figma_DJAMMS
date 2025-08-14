const fs = require('fs');
const path = require('path');

const uiDir = './src/components/ui';

// Get all .tsx files in the ui directory
const files = fs.readdirSync(uiDir).filter(file => file.endsWith('.tsx'));

files.forEach(file => {
  const filePath = path.join(uiDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Remove version numbers from imports (pattern: @x.y.z)
  content = content.replace(/@[0-9]+\.[0-9]+\.[0-9]+/g, '');
  
  fs.writeFileSync(filePath, content);
  console.log(`Fixed imports in ${file}`);
});

console.log('All imports fixed!');
