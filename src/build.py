css=open('style.css').read(); eng=open('engine.js').read(); scn=open('scanner.js').read(); adv=open('advisor.js').read(); ui=open('app.js').read(); wel=open('welcome.js').read(); intro=open('intro.js').read()
html=f'''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ميزان</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body>
<div id="app"></div>
<script>
{eng}
</script>
<script>
{scn}
</script>
<script>
{adv}
</script>
<script>
{ui}
</script>
<script>
{intro}
</script>
<script>
{wel}
</script>
</body>
</html>'''
open('index.html','w').write(html); print(len(html))
