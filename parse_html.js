const fs = require('fs');
const html = fs.readFileSync('frontend/track.html', 'utf8');
const scriptStartIndex = html.lastIndexOf('<script>');
console.log('Script starts at:', scriptStartIndex);
const scriptEndIndex = html.indexOf('</script>', scriptStartIndex);
console.log('Script ends at:', scriptEndIndex);
const htmlAfter = html.substring(scriptEndIndex + 9);
console.log('Text after script ends:\n', htmlAfter.substring(0, 200));
