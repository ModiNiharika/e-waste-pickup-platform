const acorn = require('acorn');
const fs = require('fs');
const html = fs.readFileSync('frontend/track.html', 'utf8');
const scriptBlocks = html.match(/<script>([\s\S]*?)<\/script>/g);
if (scriptBlocks) {
  const mainScript = scriptBlocks[scriptBlocks.length - 1].replace(/<\/?script>/g, '');
  try {
    acorn.parse(mainScript, { ecmaVersion: 2020 });
    console.log("Acorn AST parsed successfully.");
  } catch (e) {
    console.log("Acorn Parse Error at pos", e.pos, ":", e.message);
    const lines = mainScript.substring(0, e.pos).split('\n');
    console.log("Error near line", lines.length, ":", lines[lines.length-1]);
  }
}
