const fs = require('fs');
const html = fs.readFileSync('frontend/track.html', 'utf8');

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/g);
if (scriptMatch) {
  let mainScript = scriptMatch[scriptMatch.length - 1].replace(/<\/?script>/g, '');
  
  // mock environment
  const mockEnv = `
    const window = { open: function() { return { document: { write: function(){}, close: function(){} } }; } };
    const document = { getElementById: function(){ return { classList: { toggle: function(){} } }; } };
    const location = { replace: function(){} };
    function getUser() { return { phone_number: '123' }; }
    function injectNavbar() {}
    function showToast() {}
    function fetchJSON() { return Promise.resolve([]); }
    function renderList() {}
    function renderDetail() {}
    function selectRequest() {}
  `;
  
  try {
    eval(mockEnv + mainScript);
    console.log("Syntax is VALID!");
  } catch (e) {
    console.error("Syntax Error!", e);
  }
}
