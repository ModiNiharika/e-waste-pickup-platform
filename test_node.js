var win = { document: { write: function(s) { console.log("write:", s); }, close: function(){} } };
win.document.write(`<!DOCTYPE html>
<html>
<body>
<script>setTimeout(() => window.print(), 600);</scr` + `ipt>
</body></html>`);
console.log("SUCCESS");
