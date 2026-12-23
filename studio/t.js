(function(){
var q=new URLSearchParams(location.search),w=+(q.get("w")||390),h=+(q.get("h")||750),s=+(q.get("s")||1),p=q.get("p")||"/",mode=q.get("m")||"";
var fr=(q.get("f")||"0").split(",").map(Number),o=document.getElementById("o"),root=document.getElementById("f"),log=[];
function say(t){log.push(t);o.textContent=log.join("\n");}
var zs=(q.get("z")||"").split(",").filter(Boolean),P=(q.get("pp")||"").split(",").filter(Boolean);if(zs.length)fr=[].concat.apply([],zs.map(function(z){return fr.map(function(f){return{z:z,f:f}})}));
if(mode==="var")return void setTimeout(vars,1200);if(mode==="ab")return void setTimeout(ab,1500);if(mode==="rest")return void setTimeout(rest,1500);if(q.get("rm"))p="/rm";
setTimeout(function(){fr.forEach(function(F,i){var f=F,w0=w,h0=h;if(F.z){var a=F.z.split("x");w0=+a[0];h0=+a[1];f=F.f}
  var b=document.createElement("div");b.className="b";b.style.cssText="width:"+w0*s+"px;height:"+h0*s+"px";
  var e=document.createElement("iframe");e.width=w0;e.height=h0;e.style.transform="scale("+s+")";e.src=p;b.appendChild(e);root.appendChild(b);
  e.onload=function(){var W=e.contentWindow,D=W.document;
    W.addEventListener("error",function(x){say("ERR "+x.message)});
    setTimeout(function(){
      if(q.get('l')){var tb=D.querySelectorAll('.rc-tabs button')[+q.get('l')];tb&&tb.click()}
      var x=D.querySelector(".expand"),st=D.querySelector(".stage"),T=x?x.offsetHeight-st.offsetHeight:0,lead=st?st.offsetHeight-h0:0;
      if(mode==="perf")return perf(W,D,lead,T);if(mode==="nav")return nav(W,D,e);
      var y=f>5?f:lead+T*f; if(f<0)y=0;
      W.scrollTo({top:y,behavior:"instant"});
      setTimeout(function(){
        var c=D.querySelector(".xp-copy"),g=function(k){var n=D.querySelector(k);if(!n)return"-";var r=n.getBoundingClientRect(),cs=W.getComputedStyle(n);return[r.left,r.top,r.right,r.bottom].map(Math.round).join(",")+"/"+cs.opacity+"/"+cs.visibility[0]};
        say(w0+"x"+h0+" xp="+D.documentElement.classList.contains("xp")+" f="+f+" y="+Math.round(W.scrollY)+" sw="+D.documentElement.scrollWidth+"/"+W.innerWidth+" T="+T+" stage="+(st&&st.offsetHeight)+" stageTop="+(st&&Math.round(st.getBoundingClientRect().top))+" card="+g(".holo-wrap .float")+" copy="+g(".xp-lang.on")+" cap="+g(".xp-cap")+" art="+g(".st-art-in")+" hdr="+D.querySelector(".site-header").className+" mcta="+(D.querySelector(".mcta")||{className:""}).className);
      },1500);
    },2200);
  };
})},1500);
function nav(W,D,e){
  D.querySelector('a[href="#fit"]').click();
  setTimeout(function(){say("anchor #fit top="+Math.round(D.querySelector("#fit").getBoundingClientRect().top)+" header="+D.querySelector(".site-header").className);
    W.scrollTo({top:600,behavior:"instant"});
    setTimeout(function(){var h=D.activeElement;say("mid scroll y="+Math.round(W.scrollY)+" hero links tabbable="+(W.getComputedStyle(D.querySelector(".st-art-in")).visibility)+" cap="+W.getComputedStyle(D.querySelector(".xp-cap")).visibility);
      W.history.scrollRestoration;W.location.reload();
      e.onload=function(){setTimeout(function(){var D2=e.contentWindow.document;say("after reload y="+Math.round(e.contentWindow.scrollY)+" art="+e.contentWindow.getComputedStyle(D2.querySelector(".st-art-in")).opacity+" clip="+D2.querySelector(".xp-scene").style.clipPath.slice(0,30));
        D2.querySelector('.bar a[href="/enquire"]').click();setTimeout(function(){say("header button -> "+e.contentWindow.location.pathname);e.contentWindow.history.back();
          setTimeout(function(){var W3=e.contentWindow,D3=W3.document;say("back -> "+W3.location.pathname+" y="+Math.round(W3.scrollY)+" clip="+D3.querySelector(".xp-scene").style.clipPath.slice(0,30)+" wipe="+(D3.querySelector(".wipe")||{style:{}}).style.display);
            W3.scrollTo({top:1057,behavior:"instant"});setTimeout(function(){D3.querySelector(".xp-cap a").click();setTimeout(function(){say("caption link -> "+W3.location.pathname)},2500)},900)},2500)},2500)},1500)};
    },900)},2600)}
function frame(src,W0,H0,wait,fn){root.innerHTML="";var e=document.createElement("iframe");e.width=W0;e.height=H0;e.src=src;var n=0;e.onload=function(){if(n++)return;setTimeout(function(){fn(e)},wait)};root.appendChild(e)}
function ab(){var dist=+(q.get("d")||1050),l=["/","/old","/","/old"];(function nx(){var u=l.shift();if(!u)return say("done");frame(u,w,h,1800,function(e){var W=e.contentWindow,d=[],t0=0,l0=0;
  W.requestAnimationFrame(function st(n){if(!t0)t0=n;else d.push(n-l0);l0=n;var k=(n-t0)/2500;W.scrollTo({top:dist*Math.min(1,k),behavior:"instant"});if(k<1)return W.requestAnimationFrame(st);d.sort(function(a,b){return a-b});say(u+" frames="+d.length+" median="+d[d.length>>1].toFixed(1)+" p95="+d[Math.floor(d.length*.95)].toFixed(1));nx()})})})()}
function vars(){var V={base:[],noblur:[".site-header{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"],noart:[".xp-far,.xp-near{display:none!important}"],noback:[".xp .expand .xp-back{display:none!important}"],nofilter:[".xp .expand.opened .holo{filter:none!important}"],
 noscene:[".xp .expand .xp-scene{display:none!important}"],noclip:[".xp-scene,.xp-back{clip-path:none!important}"],stage0:[".stage-svg{display:none!important}"],noscale:[".xp-near,.xp-far{transform:none!important}"],nograin:["body::before,body::after{display:none!important}"]};
(q.get("css")||"").split("~").filter(Boolean).forEach(function(c,i){V["c"+i]=[c]});var dist=+(q.get("d")||1050),l=(q.get("v")||Object.keys(V).join(",")).split(",");(function nx(){var u=l.shift();if(!u)return say("done");frame("/",w,h,1300,function(e){var W=e.contentWindow,d=[],t0=0,l0=0;
  var sh=[].filter.call(W.document.styleSheets,function(x){return /site.css/.test(x.href||"")})[0];u.split("+").forEach(function(k){V[k].forEach(function(r){sh.insertRule(r,sh.cssRules.length)})});W.dispatchEvent(new W.Event("resize"));
  W.requestAnimationFrame(function st(n){if(!t0)t0=n;else d.push(n-l0);l0=n;var k=(n-t0)/2000;W.scrollTo({top:dist*Math.min(1,k),behavior:"instant"});if(k<1)return W.requestAnimationFrame(st);d.sort(function(a,b){return a-b});say(u+" frames="+d.length+" mean="+(d.reduce(function(a,b){return a+b},0)/d.length).toFixed(1)+" p95="+d[Math.floor(d.length*.95)].toFixed(1));nx()})})})()}
function rest(){frame("/",1440,813,1800,function(e){var W=e.contentWindow;W.scrollTo({top:1057,behavior:"instant"});setTimeout(function(){W.document.querySelector(".xp-cap a").click();setTimeout(function(){say("caption link -> "+e.contentWindow.location.pathname);e.contentWindow.history.back();
  setTimeout(function(){var W3=e.contentWindow,D3=W3.document;say("back -> "+W3.location.pathname+" y="+Math.round(W3.scrollY)+" capvis="+W3.getComputedStyle(D3.querySelector(".xp-cap")).visibility+" wipe="+(D3.querySelector(".wipe")?W3.getComputedStyle(D3.querySelector(".wipe")).display:"none"));
  frame("/",405,750,1800,function(e){var W=e.contentWindow,D=W.document;W.scrollTo({top:700,behavior:"instant"});setTimeout(function(){var b=D.querySelector(".site-header button");say("menu button: "+(b&&(b.getAttribute("aria-label")||b.textContent.trim())));b&&b.click();setTimeout(function(){say("menu expanded="+(b&&b.getAttribute("aria-expanded"))+" y="+Math.round(W.scrollY));
    // keyboard: which hero links can take focus once the site is open
    say("focusable in view: "+[].filter.call(D.querySelectorAll(".stage a,.stage button"),function(a){return W.getComputedStyle(a).visibility==="visible"}).map(function(a){return a.textContent.trim().slice(0,18)}).join(" | "))},900)},1200)})},2500)},2300)},1200)})}
function perf(W,D,lead,T){var t0,l,d=[],N=+(q.get("ms")||3000),shift=0;
  try{new W.PerformanceObserver(function(a){a.getEntries().forEach(function(z){shift+=z.value})}).observe({type:"layout-shift",buffered:true})}catch(x){}
  W.requestAnimationFrame(function st(n){if(!t0){t0=l=n}else d.push(n-l);l=n;var k=(n-t0)/N;W.scrollTo({top:(lead+T)*Math.min(1,k),behavior:"instant"});if(k<1)W.requestAnimationFrame(st);else{d.sort(function(a,b){return a-b});say("frames="+d.length+" median="+d[d.length>>1].toFixed(1)+"ms p95="+d[Math.floor(d.length*.95)].toFixed(1)+"ms max="+d[d.length-1].toFixed(1)+"ms CLS="+shift.toFixed(4))}})}
})();
