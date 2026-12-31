# audit65 T8 — frase → comprobación. Entrada: rb_raw.txt (pdftotext). Salida: out/sentences65.tsv + resumen.
import re,json,sys
from collections import Counter,defaultdict
L=open('rb_raw.txt',encoding='utf8').read().split('\n')
A=[(109,'0','Intro/Glosario'),(392,'1.A','1.A Hexes de tierra A.1-A.4'),(588,'1.B','1.B Áreas occidentales'),(599,'1.C','1.C Áreas marítimas'),(631,'1.D','1.D Clave del mapa'),(689,'1.G','1.E-G SW/Objetivos/PV'),(719,'1.H','1.H Turnos/clima'),(726,'1.J','1.J Acción'),(741,'1.I','1.I Iniciativa'),(766,'1.F','1.F Objetivos'),
(788,'2.1','2.1 Unidades de combate'),(793,'1.L','1.L-P Cajas del mapa'),(816,'2.1.1','2.1.1 Categorías/tipos'),(834,'1.Q','1.Q Clima'),(897,'2.1.3','2.1.3 Pasos/pips'),(913,'2.1.2','2.1.2 Facciones/naciones'),(950,'2.1.4','2.1.4 Nombre'),(961,'2.1.5','2.1.5 Insignias'),(970,'2.1.6','2.1.6 ZOC'),
(1016,'2.2','2.2 Partisanos'),(1024,'2.3','2.3 Aéreos'),(1075,'2.3.1','2.3.1 Propiedades aéreas'),(1084,'2.3.2','2.3.2 Colocación aérea'),(1120,'2.4','2.4 Navales'),(1142,'2.3.3','2.3.3 Aéreos en combate'),(1195,'2.4.1','2.4.1 Props navales'),(1197,'2.4.2','2.4.2 Cabezas de playa'),(1220,'2.5','2.5 Marcadores de orden'),(1259,'2.5.1','2.5.1 Órdenes Ops'),(1314,'2.5.2','2.5.2 Órdenes generales'),(1350,'2.6','2.6 Otros marcadores'),
(1404,'3.1','3.1 Eventos'),(1435,'3.2','3.2 Acción'),(1539,'3.3','3.3 Referencia'),(1590,'5.1','5.1 Costes iniciativa'),(1613,'5.2','5.2 Disparadores de evento'),(1823,'7.1','7.1 Redeploy'),(1991,'7.2','7.2 Attack'),(1993,'7.4','7.4 Attack/Redeploy'),(2048,'7.3','7.3 Redeploy/Attack'),(2056,'7.5','7.5 HQ'),(2065,'7.6','7.6 Recruit'),(2118,'7.7','7.7 Mechanize'),(2186,'7.9','7.9 SW'),(2199,'7.8','7.8 Partisanos'),(2253,'7.9.2','7.9.2 SW unidades'),(2294,'7.9.3','7.9.3 SW naval'),(2337,'7.9.4','7.9.4 Fin SW'),
(2343,'7.10','7.10 Escasez'),(2352,'8','8 Combate (intro)'),(2363,'7.11','7.11 Fallo de mando'),(2369,'7.12','7.12 Re-Seed'),(2395,'8.S1','8 Paso 1'),(2421,'8.S2','8 Paso 2'),(2440,'8.S3','8 Paso 3'),(2468,'8.S4','8 Paso 4'),(2502,'8.S6','8 Paso 6'),(2545,'8.S5','8 Paso 5'),(2568,'8.S7','8 Paso 7-8'),(2577,'8.1','8.1 Superioridad aérea'),(2613,'9.1','9.1 Intercepción'),(2671,'9.2','9.2 Ataque naval'),(2730,'9.1.1','9.1.1 Mod SW'),(2760,'10.1','10.1 Procedimiento'),(2792,'10.2','10.2 Detalle eventos'),(2827,'10.3','10.3 Aéreos'),(2923,'10.3.2','10.3.2 Élite'),(2929,'11','11 Suministro'),(2972,'11.1','11.1 Terrestres'),(3039,'12','12 Nuevo turno'),(3043,'11.2','11.2 Navales'),(3063,'11.3','11.3 Aislamiento'),(3078,'12','12 Nuevo turno'),(3133,'13','13 Victoria'),(3140,'13.1','13.1 PV'),(3218,'14','14 Overlord')]
A.sort()
def sec(i):
    s=A[0]
    for a in A:
        if a[0]<=i:s=a
    return s
rows=[];cur='';curln=0
def flush(t,ln):
    t=re.sub(r'\s+',' ',t).strip()
    if len(t)<12:return
    for s in re.split(r'(?<=[.!?:;])\s+(?=[A-Z●◦•\d(“"‘\'-])',t):
        s=s.strip()
        if len(s)>=12:rows.append((ln,s))
for i,l in enumerate(L[108:3225],start=109):
    t=l.strip()
    if not t or re.match(r'^(©|DOWNFALL:|\d{1,2}$)',t):
        flush(cur,curln);cur='';continue
    if t.startswith(('●','◦','•')) or re.match(r'^[A-Z][A-Z ]{6,}\.',t):
        flush(cur,curln);cur=t;curln=i;continue
    if not cur:curln=i
    cur+=' '+t
flush(cur,curln)

# Cobertura por sección (SEC) + refinado por palabras clave (KW). Cada entrada: códigos de comprobación.
C={
'stk':'stack65 (2400) + audit64 stack64 (10 584) + cmp_reach (15 356)',
'ctl':'m65 CITY-CONTROL/OBJ-OWNER + vpsync65 (6000) + audit61 CTRL/OBJ',
'imp':'mapscan65 (T2/T5) + audit62-64 escaneos de imagen; ex. 2619/2620 (audit63)',
'bor':'retreat65 (fronteras A.4) + audit64 border64 + cmp_reach',
'mov':'audit61 mov61 (≈171k destinos) + audit64 cmp_reach (15 356) + mov64',
'p2p':'audit61 p2p61/p2plim61 (3 712 destinos) + audit62 fleet.js',
'zoc':'retreat65/aph65 (ZOC enemiga Eje vs no-Eje) + audit64 cmp_reach + audit63 ej. ZOC',
'sup':'sup61_65 (61 casos) + supfull65 (3 024) + aph65 (2 000 comp.) + audit63 sup63 (≈330k) + audit61 sup61',
'air':'aph65 + audit64 airrange64 (12 000)/airdrop64/rebase* + m65 NT6-AIR (24 partidas)',
'ret':'retreat65 (61 264 comp. de impactos, 18 532 retiradas, ejecución) + retreat64 + ret47',
'adv':'audit64 advforce64/advprobe/beachadv64 + audit62 ADV monitor',
'cmb':'audit61 crt61 (143 celdas) + audit62 combat.js/cardtest (≈41 cartas) + audit63 a11f63',
'vp':'vpsync65 (6000) + evend65 (1800) + m65 VP-DELTA/END (24 partidas)',
'wth':'m65 WEATHER-* (24 partidas) + tabla del Turn Track (T1) + audit61 ej. clima',
'init':'audit61 INIT + m65 + audit64 ovlinit/ovlext',
'nt':'m65 NEWTURN/NT3-NT7 (24 partidas) + audit61 ej. Nuevo Turno',
'ev':'evend65 (E2/E5/E19) + audit62 e9test/evforce + m65 (robos, descartes, air)',
'rec':'m65 REC-STEPS/MECH-STEPS + imágenes (T1) + audit63 rec63 + audit62 A28',
'par':'audit62 PRET + partflow57 + audit64 border/stack',
'sea':'audit61 SEA + audit62 fleet.js (119) + audit63 seafuzz + aph65 (mar Overlord)',
'ovl':'audit64 ovlinit64/ovlext64/ovlmon64 (6 partidas) + audit63 ovfuzz + audit62 ovltest + aph65 (mar Overlord WEST; OKH/SOV Báltico-Negro) + 24 partidas v071 + 3 v072',
'ord':'ordmon65 (7.10 Escasez / 7.11 Fallo de mando / 7.12 Re-Seed: 6 partidas, 0 viol.) + audit61 ord61 / INIT-COST / SETUP-ORDERS + m65 NT7',
'sw':'audit62/63 SW (E9 120 resoluciones) + vpsync65 (objetivos SW) + audit61 mon',
'crd':'audit61/62 ofertas+cartas (≈41 cartas) + evend65',
'map':'mapscan65/rivscan65/seascan65 (T2/T5) + audit62-64 escaneos',
'cmp':'definición de componentes: validada por los datos del bundle contra imágenes (audit61 badge2, audit62 mksheets) — sin lógica ejecutable',
'ex':'ejemplo impreso: ver audit61 t_examples (25), audit63 ex_supply/ex_misc; no reproducibles → NOVERIF61-63',
}
SEC=[ # (regex sección, código por defecto)
(r'^0$','cmp'),(r'^1\.A$','stk'),(r'^1\.B$','air'),(r'^1\.C$','sea'),(r'^1\.D$','map'),(r'^1\.(G|F)$','vp'),(r'^1\.H$','wth'),(r'^1\.Q$','wth'),(r'^1\.I$','init'),(r'^1\.J$','ord'),(r'^1\.L$','cmp'),
(r'^2\.1(\.[1-5])?$','cmp'),(r'^2\.1\.6$','zoc'),(r'^2\.2$','par'),(r'^2\.3(\.1)?$','air'),(r'^2\.3\.2$','air'),(r'^2\.3\.3$','cmb'),(r'^2\.4(\.1)?$','sea'),(r'^2\.4\.2$','sea'),(r'^2\.5(\.[12])?$','ord'),(r'^2\.6$','cmp'),
(r'^3\.[123]$','crd'),(r'^5\.1$','init'),(r'^5\.2$','nt'),(r'^7\.1$','mov'),(r'^7\.[2345]$','cmb'),(r'^7\.6$','rec'),(r'^7\.7$','rec'),(r'^7\.8$','par'),(r'^7\.9','sw'),(r'^7\.1[0-2]$','ord'),(r'^8','cmb'),(r'^9','sea'),(r'^10\.1$','ev'),(r'^10\.2$','ev'),(r'^10\.3','air'),(r'^11','sup'),(r'^12$','nt'),(r'^13','vp'),(r'^14$','ovl')]
KW=[ # palabras clave → código (más específico que la sección)
(r'\bstack(ing)?\b|pips','stk'),(r'border|national','bor'),(r'\bzoc|zone of control|hexspine','zoc'),(r'retreat','ret'),(r'\badvance','adv'),
(r'weather|snow\b|mud\b','wth'),(r'victory point|\bvp\b|objective|surrender|ve-day|red tide|united nations','vp'),(r'supply|isolat','sup'),(r'recruit|mechani[sz]e','rec'),
(r'air unit|air range|rebase|placed in .*(city|rail)','air'),(r'port-to-port|fleet|naval|sea area|interception|beachhead|mulberry','sea'),(r'partisan','par'),
(r'new turn|game turn marker','nt'),(r'initiative|⌛','init'),(r'order marker|draw cup|planning box','ord'),(r'overlord','ovl')]
EX=re.compile(r'^(for example|example\b|in this (example|scenario)|the (soviet|western|okh|okw|axis)( faction| player)? (then |now )?(roll|rolls|advance|advances|chooses|decides|plays|retreat|retreats)|note that|(hex|units?) \d{4})',re.I)
UI=re.compile(r'\b(rulebook|credits|designer|playtest|page|figure|shown|depicted|printed|illustrat|icon|symbol|color|colour|image|track is|box is|the .* box)\b',re.I)
out=[];cnt=Counter();bysec=defaultdict(Counter)
for ln,t in rows:
    sid,title=sec(ln)[1],sec(ln)[2]
    if sid in('13.1','13') and re.search(r'naval|fleet|baltic|black sea|overlord|sea area|port-to-port|western control|soviet control',t.lower()):sid,title='14','14 Overlord'
    dflt=None
    for rx,c in SEC:
        if re.search(rx,sid):dflt=c;break
    low=t.lower();cat='REGLA';chk=None;why='sección'
    if EX.search(t):cat='EJEMPLO';chk='ex'
    else:
        for rx,c in KW:
            if re.search(rx,low):chk=c;why='palabra clave';break
        if not chk:chk=dflt
    if sid=='14':chk='ovl';why='sección'
    if dflt=='cmp' and chk=='cmp':cat='COMPONENTE/DEFINICIÓN'
    if not chk:chk='NONE'
    out.append((ln,sid,title,cat,chk,why,t));cnt[(cat,chk)]+=1;bysec[sid][chk]+=1
open('out/sentences65.tsv','w',encoding='utf8').write('\n'.join('\t'.join([str(ln),sid,title,cat,chk,C.get(chk,'SIN COBERTURA'),why,t]) for ln,sid,title,cat,chk,why,t in out))
print(len(out),Counter(c for _,_,_,cat,c,_,_ in out).most_common())
print(Counter(cat for _,_,_,cat,_,_,_ in out))
