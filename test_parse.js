const fs = require('fs');
const html = fs.readFileSync('frontend/track.html', 'utf8');
const scriptBlock = html.split('<script>')[2].split('</script>')[0];
try {
  new Function(scriptBlock);
  console.log("Syntax is VALID!");
} catch(e) {
  console.log("Syntax is INVALID:", e);
}
