var win = { document: { write: function(x) { console.log("write called"); }, close: function() {} } };
win.document.write(`<!DOCTYPE html>
<html>
<body>
<script>setTimeout(() => window.print(), 600);</scr` + `ipt>
</body></html>`);
