export const STORAGE_KEY = "tv-settings";

export const BEFORE_PAINT_SCRIPT = `(function(){var d=document.documentElement;try{var s=JSON.parse(localStorage.getItem("${STORAGE_KEY}")||"{}");if(s.phosphor)d.dataset.phosphor=s.phosphor;if(s.picture)d.dataset.picture=s.picture;if(!sessionStorage.getItem("tv-warm")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.boot="";sessionStorage.setItem("tv-warm","1")}}catch(e){}})()`;
