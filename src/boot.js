import {launch} from './main.js'

document.getElementById('rotateBtn')?.addEventListener('click',()=>{
  const el=document.getElementById('rotate')
  if(el)el.style.display='none'
})
launch()
