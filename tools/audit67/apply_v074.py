#!/usr/bin/env python3
# audit67 (BO): parche v073 -> v074 sobre una COPIA de engine.js. Uso: apply_v074.py [src] [dst]
# Cambios (cada uno con su sonda en audit67/, ver RULESAUDIT_audit67.md):
#  P1 (t1_67.js) decideRetreat valida partisanMoves: destino ∈ pending.partisanOptions[id] y destino obligatorio para todo partisano con camino
#     (rb 2.2 «When a partisan retreats, any adjacent hex in the same country and not containing a partisan or Axis unit is a valid retreat hex»; 8 Paso 6 «retreat of all surviving defending units»).
#     Antes: cualquier destino (otro país, hex con unidad del Eje/partisano, hex inexistente) y la omisión eran aceptados.
import sys,re
src=sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/rel6/Downfall_digital/engine.js'
dst=sys.argv[2] if len(sys.argv)>2 else '/home/claude/work/audit67/engine_v074.js'
s=open(src,encoding='utf8').read()
def rep(old,new,count=1):
    global s
    n=s.count(old);assert n==count,(old[:60],n)
    s=s.replace(old,new)
# P1
rep(r'throw new Error("destino de retirada inv\xE1lido")}{let t={};for(let[i,o]of Object.entries(a.moves||{}))(t[String(o)]=',
    r'throw new Error("destino de retirada inv\xE1lido")}{let po=n.partisanOptions||{};for(let[t,i]of Object.entries(a.partisanMoves||{}))if(!po[t]||!po[t].includes(String(i)))throw new Error("destino de retirada de partisano inv\xE1lido");for(let t of Object.keys(po))if(po[t].length&&!(a.partisanMoves||{})[t])throw new Error("falta destino de partisano "+t)}{let t={};for(let[i,o]of Object.entries(a.moves||{}))(t[String(o)]=')
# P2 (react67.js) A16/W2: rechazar W2 suprimía la oferta de A16 (flujo situacional y ataque libre) y W2 jugada suprimía A16 en los tres flujos.
#     Ambas cartas se activan por la MISMA jugada («Play when OKW plays a card» / «Play when your opponent plays an Axis card»): cada poseedor decide por separado;
#     W2 jugada + A16 «recoger» => la carta no hace efecto y va a la mano; A16 «eliminar partisano» sigue disponible.
# flujo situacional
rep(r'case"react_offer":{let s=Ye(),t=e.rxCtx,i=s.resolve(e,a,r),o=s.offer(e,t.F,t.card,a.asked);if(!i.cancel&&!i.take&&r.play&&o)return{pending:{...o,partisans:s.partisanOptions(e)}};if(e.rxCtx=null,i.cancel)return ln.discard(e,t.F,t.card),M(e,"card_cancelled",{card:t.card}),R(e,l,null);if(i.take){let f=e.hands[t.F];return f.splice(f.indexOf(t.card),1),e.hands[i.take].push(t.card),Cl(e,t.F,t.card,!0),R(e,l,q(e,l))}return Cl(e,t.F,t.card),R(e,l,q(e,l))}',
    r'case"react_offer":{let s=Ye(),t=e.rxCtx,i=s.resolve(e,a,r),o=s.offer(e,t.F,t.card,a.asked);if(i.cancel&&(t.cancelled=!0),!i.take&&o)return{pending:{...o,partisans:s.partisanOptions(e)}};if(e.rxCtx=null,i.take){let f=e.hands[t.F];return f.splice(f.indexOf(t.card),1),e.hands[i.take].push(t.card),t.cancelled?(M(e,"card_cancelled",{card:t.card}),R(e,l,null)):(Cl(e,t.F,t.card,!0),R(e,l,q(e,l)))}return t.cancelled?(ln.discard(e,t.F,t.card),M(e,"card_cancelled",{card:t.card}),R(e,l,null)):(Cl(e,t.F,t.card),R(e,l,q(e,l)))}')
# ataque libre (A23)
rep(r'let s=Ye(),t=e.rxCtx,i=s.resolve(e,n,Mc(l));if(e.rxCtx=null,e.pending=null,i.take){let o=e.hands[t.F];o.splice(o.indexOf(t.card),1),e.hands[i.take].push(t.card)}else oi.discard(e,t.F,t.card);if(i.cancel){he(e,"card_cancelled",{card:t.card});break}ui(e,t.F,t.card);break}',
    r'let s=Ye(),t=e.rxCtx,i=s.resolve(e,n,Mc(l));i.cancel&&(t.cancelled=!0);let rr=i.take?null:s.offer(e,t.F,t.card,n.asked);if(rr){e.pending={...rr,partisans:s.partisanOptions(e)};break}if(e.rxCtx=null,e.pending=null,i.take){let o=e.hands[t.F];o.splice(o.indexOf(t.card),1),e.hands[i.take].push(t.card)}else oi.discard(e,t.F,t.card);if(t.cancelled){he(e,"card_cancelled",{card:t.card});break}ui(e,t.F,t.card);break}')
# combate (cartas de combate/HQ)
rep(r't.cancel&&(r.rxQueue.shift(),i.cancelled=!0,r.rxDone.push(i)),t.take&&(i.take=t.take),Dt(e,l)}',
    r't.cancel&&(i.cancelled=!0),t.take&&(i.take=t.take),Dt(e,l)}')
# P3 (s18_67.js) S18 «National Liberation Army»: (a) «within 2 hexes of a Soviet combat unit»: las fortalezas SON unidades de combate (rb 2.1.1 «Combat units come in three categories: Infantry, armored and fortress»;
#     rb 8 distingue «any non-fortress combat unit» cuando quiere excluirlas) -> ya no se excluyen como referencia; (b) «The hex must be empty and not in an Axis ZOC, or must be friendly»:
#     un partisano es una unidad (Glosario «Unit») -> un hex con partisano soviético es «friendly» (vale aunque esté en ZOC) y un hex con sólo un partisano occidental no está vacío ni es friendly.
rep(r'o.hex&&!o.removed&&o.faction==="SOV"&&ca.curType(o)!=="fortress").map(o=>o.hex);for(let o of s.filter(f=>!f.hex)){',
    r'o.hex&&!o.removed&&o.faction==="SOV").map(o=>o.hex);for(let o of s.filter(f=>!f.hex)){')
rep(r'?r.stackOk(e,[o.id],u,o.faction):l.hexInZoc(u,t)?!1:r.stackOk(e,[o.id],u,o.faction)});f.length&&n.push({id:o.id,kind:"new",hexes:f})',
    r'?r.stackOk(e,[o.id],u,o.faction):(()=>{let pp=Object.values(e.partisans).filter(x=>x.hex&&String(x.hex)===u);return pp.length?pp.some(x=>x.faction==="SOV")&&r.stackOk(e,[o.id],u,o.faction):!l.hexInZoc(u,t)&&r.stackOk(e,[o.id],u,o.faction)})()});f.length&&n.push({id:o.id,kind:"new",hexes:f})')
# P4 (OPEN-S23-S13-PLAYABLE, 2.ª lectura): rb 7 Paso 2 «The active faction may play ONE Headquarters action card…»: ninguna regla condiciona jugar un HQ a que su efecto numérico se aplique
#     (elección del jugador). S23 (imagen): el párrafo «After combat is resolved on Turn 3 or later, remove this card from the game and gain 1 Soviet infantry step» es INDEPENDIENTE de «If attacking any hex on or south of hexrow 29»
#     -> jugable también defendiendo / atacando fuera de la fila 29 (sin pip ni DRM, pero con el paso). S13 igual: atacando fuera de la fila 37 se puede jugar sin efecto.
rep(r'S13:()=>l.role==="def"?{p:1,d:1}:l.role==="att"&&gi(l.hex)>=37?{p:0,d:1}:null,',
    r'S13:()=>l.role==="def"?{p:1,d:1}:l.role==="att"&&gi(l.hex)>=37?{p:0,d:1}:{p:0,d:0},')
rep(r'S23:()=>l.role==="att"&&gi(l.hex)<=29?{p:1,d:1}:null,',
    r'S23:()=>l.role==="att"&&gi(l.hex)<=29?{p:1,d:1}:{p:0,d:0},')
# P5 (OPEN-VLASOV, 2.ª lectura; vlasov67.js): la ficha «OKH Vlasov» lleva DOS banderas (alemana + San Andrés; img/OKH Vlasov.png, única ficha con dos) y rb 11: «A supply source for a given combat unit is any friendly-controlled
#     land hex or land area containing a flag symbol matching the flag on the unit» + 7.6.2 «showing a national flag matching the unit's flag». El mapa SÍ tiene la bandera de San Andrés (Kiev 3230 y Minsk 3528, 2 coincidencias de plantilla).
#     -> Vlasov traza suministro / entra en hexes con bandera alemana (GE) O de San Andrés (antes sólo Kiev y Minsk: sin ellas quedaba sin suministro posible).
rep(r'd===a||a==="VLASOV"&&(String(h)==="3230"||String(h)==="3528")||d==="MULBERRY"',
    r'd===a||a==="VLASOV"&&(String(h)==="3230"||String(h)==="3528"||d==="GE")||d==="MULBERRY"')
rep(r'if(n==="VLASOV")for(let i of["3230","3528"])t[i]===Ma(a.faction)&&gn(e,a,i,1)&&s.push(i);',
    r'if(n==="VLASOV"){for(let[i,o]of Object.entries(l.hexes))o.kind==="land"&&o.flag==="GE"&&t[i]===Ma(a.faction)&&gn(e,a,i,1)&&s.push(i);for(let i of["3230","3528"])t[i]===Ma(a.faction)&&gn(e,a,i,1)&&s.push(i)}')
# P7 (rb 2.4.2 «Only Western units can move, retreat or advance across that beach hexside»; t1_67 beach): el avance excluía sólo al Eje; el texto excluye a TODA unidad no occidental (la retirada ya usaba !=="WEST"). Inalcanzable en la práctica para el soviético (nunca ataca un hex de playa occidental), pero literal.
rep(r'let i=t.filter(o=>!(V(o.faction)==="AXIS"&&(l.side(o.hex,r.target)||{}).beach)&&',
    r'let i=t.filter(o=>!(V(o.faction)!=="WEST"&&(l.side(o.hex,r.target)||{}).beach)&&')
open(dst,'w',encoding='utf8').write(s);print('ok',dst)
