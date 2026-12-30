// Shared finishing pass. Group related controls by alignment and spacing.
const sheet=document.createElement('style')
sheet.textContent=`
body.quay #sceneActions{
 position:fixed;inset:auto;box-sizing:border-box;margin:0;padding:7px;
 width:min(244px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow:auto;
 color:var(--chalk);border:1px solid #ffffff25;border-radius:16px;
 background:#142426f7;box-shadow:0 12px 28px #02161757;font:600 15px/1.3 system-ui;
}
body.quay #sceneActions::backdrop{background:transparent}
body.quay #sceneActions strong{display:block;font-size:13px;color:var(--gold);text-transform:capitalize;overflow-wrap:anywhere;padding:7px 10px 10px;border-bottom:1px solid #ffffff23;margin-bottom:4px}
body.quay #sceneActions button{display:flex;align-items:center;gap:12px;width:100%;min-height:39px;background:none;box-shadow:none;border:0;padding:9px 10px;border-radius:9px;text-align:left;font:inherit;color:inherit}
body.quay #sceneActions button svg{color:var(--mint);width:19px;height:19px}
body.quay #sceneActions button:is(:focus-visible,:hover){background:#29514d;color:white;outline:none}
@media(pointer:coarse){body.quay #sceneActions button{min-height:46px}}
body.quay:is(.quay) :is(#townDock,nav,#growthHud,#firstOrder.small,#hotkeys,#crewStatus,#crews details){
 border-color:transparent!important;box-shadow:none!important;background:transparent!important;
 text-shadow:0 1px 3px #041413,0 0 6px #081e1e,0 1px 2px #041413}
body.quay #townDock button,body.quay>nav button,body.quay #growthHud .growthDetails,body.quay #firstOrder.small button{ text-shadow:inherit }
body.quay #townDock button svg,body.quay>nav svg,body.quay #growthHud .growthDetails svg{filter:drop-shadow(0 1px 2px #071c1b)}
body.quay #townDock button,body.quay>nav,body.quay #firstOrder,body.quay #hotkeys{z-index:5}
body.quay>nav :is(#funds,#preferences){color:#fff7dc;opacity:1;text-shadow:0 1px 3px #041413,0 1px 5px #041413}
body.quay>nav svg,body.quay #firstOrder.sandbox button svg{filter:drop-shadow(0 1px 3px #071c1b)}
body.quay:not(:has(dialog[open])):not(.cityMode)::before{
 content:'';position:fixed;inset:0;height:auto;z-index:auto;pointer-events:none;
 background:linear-gradient(180deg,#071b20a6,transparent 17%,transparent 84%,#071b20cc),
 radial-gradient(ellipse 410px 205px at 0 10%,#071d20a8,transparent)}
body.quay #growthHud .growthDetails{gap:4px;padding:6px 9px 10px}
body.quay #growthHud .growthGuides{color:#f0faf7}
body.quay #growthHud::after{height:2px;border-radius:8px}
body.quay #growthHud #growthToggle{text-shadow:none}
body.quay #townDock button:is(:hover,:focus-visible),body.quay>nav button:hover{background:#102b39a6}
body.quay #firstOrder.sandbox button:is(#chooseSite,.primary),body.quay #firstOrder.sandbox header button{background:#10222560!important;border:0;box-shadow:none;text-shadow:0 1px 3px #071c1b}
body.quay #firstOrder.sandbox button.primary,body.quay #firstOrder #askCrew{color:var(--mint)!important}
body.quay #hotkeys span{white-space:nowrap}
@media(max-width:800px){body.quay #hotkeys{gap:8px;font-size:12px}}
body.quay #notice{border:0;box-shadow:none;background:#102728e8;border-radius:10px}
body.quay dialog:is(#townHub,#registry,#orders,#lab,#fieldPanel,#settings){
 border:1px solid #ecfff422;box-shadow:0 14px 52px #04141566;background:#142426f7;border-radius:18px}
body.quay dialog#townHub section{gap:5px 14px;padding-inline:17px}
body.quay dialog#townHub section h3{color:var(--gold);margin:12px 0 2px;font-size:14px;letter-spacing:.01em}
body.quay dialog#townHub section button:is(:not(#stations),#stations):not([aria-pressed=true],#collectGoals,#featuredGoal),
body.quay #orders #quickOrders button:not([aria-pressed=true]),
body.quay #fieldGrid button:not(.selected,.equipped,.warn,.swatch),
body.quay #settings :is(fieldset,article),body.quay #registry #deeds article,
body.quay #townHub section :is(.crewGoal,.crewStatus,.crewCards article,.growthStats span,.crewHelp),
body.quay #registry section.business,body.quay #orders #examples article{
 background:transparent;box-shadow:none;border:0;border-radius:0;border-bottom:1px solid #b6e5d524}
body.quay dialog#townHub section button:is(:not(#stations),#stations){min-height:49px;padding:9px 3px;gap:9px;font-size:14px}
body.quay dialog#townHub section button small{color:#bed2d0}
body.quay dialog#townHub section button:disabled{opacity:.7}
body.quay dialog#townHub section button:is(:not(#stations),#stations):enabled:is(:hover,:focus-visible),
body.quay #orders #quickOrders button:hover,body.quay #fieldGrid button:not(.swatch):hover{
 background:#80efcb17;border-radius:10px;color:var(--mint)}
body.quay #townHub section :is(.crewGoal,.crewStatus,.crewCards article){padding:10px 3px}
body.quay #townHub section .crewGoal small{display:block;line-height:1.55;font-size:13px;margin-top:3px;color:#daebe7}
body.quay #townHub section .crewGoal strong{font-size:16px}
body.quay #townHub section .crewCards{gap:7px 16px}
body.quay #registry #deeds article{padding:15px 4px;border-bottom-color:#80efcb59}
body.quay #registry section.business{padding-inline:0}
body.quay #registry #deeds article:last-child{border-bottom:none}
body.quay #orders #quickOrders button{padding-block:10px;min-height:44px}
@media(max-width:490px){
 body.quay dialog#townHub section{gap:4px 11px;padding-inline:14px}
 body.quay dialog#townHub section button:is(:not(#stations),#stations){gap:7px;font-size:13px}
 body.quay #notice:not([hidden]){font-size:13px;max-width:calc(100vw - 36px)}
}
`
document.head.append(sheet)
