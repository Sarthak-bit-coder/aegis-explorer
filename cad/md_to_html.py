import re,html,sys
out=[];inl=lambda t:re.sub(r'`(.+?)`',r'<code>\1</code>',re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',html.escape(t)));ul=tb=0
def close():
    global ul,tb
    if ul:out.append(ul);ul=0
    if tb:out.append('</table>');tb=0
for l in open('BUILD-PLAN.md',encoding='utf8').read().split('\n'):
    if l.startswith('- '):
        if not ul:close();out.append('<ul>');ul='</ul>'
        out.append('<li>'+('<i class=b></i>' if '[ ]' in l[:6] else '')+inl(l[2:].replace('[ ] ','',1)));continue
    if re.match(r'\d+\. ',l):
        if not ul:close();out.append('<ol>');ul='</ol>'
        out.append('<li>'+inl(l.split('. ',1)[1]));continue
    if l.startswith('|'):
        if '---' in l:continue
        c='td' if tb else 'th'
        if not tb:close();out.append('<table>');tb=1
        out.append('<tr>'+''.join(f'<{c}>{inl(x.strip())}' for x in l.strip('|').split('|')));continue
    close()
    if l.startswith('#'):n=l.count('#',0,4);out.append(f'<h{n}>{inl(l[n+1:])}</h{n}>')
    elif re.match(r'\*\*\w{3} (Dec|Jan) \d+\*\*',l):out.append(f'<h3>{inl(l).replace("<b>","").replace("</b>","")}</h3>')
    elif l:out.append('<p>'+inl(l)+'</p>')
open('build/BUILD-PLAN.html','w',encoding='utf8').write('<!doctype html><html lang=en><meta charset=utf-8><title>Aegis build plan</title><style>@page{size:letter;margin:15mm}body{font:10.5pt/1.4 Arial;color:#111}h2{margin:18px 0 4px;border-bottom:2px solid #1d3340}h3{margin:10px 0 2px;font-size:11.5pt;color:#1d3340}h2,h3{break-after:avoid}ul{margin:2px 0;padding-left:6px}ol{padding-left:20px}ul li{list-style:none;padding-left:19px;text-indent:-19px;margin:3px 0;break-inside:avoid}.b{display:inline-block;width:11px;height:11px;border:1.3px solid #333;margin-right:7px}table{border-collapse:collapse}th,td{border:1px solid #bbb;padding:4px 9px;text-align:left}</style>'+'\n'.join(out))
