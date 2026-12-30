if(self===top)location.replace('/admin#'+(new URLSearchParams(location.search).get('view')||'home'))
else{
 const map={overview:'home',content:'museum',products:'products'}
 let prev=location.search
 setInterval(()=>{
 if(document.querySelector('.orders-login')){parent.location.assign('/admin');return}
 if(location.search!==prev){
 const view=new URLSearchParams(location.search).get('view')||'overview'
 parent.location.hash=map[view]||view;prev=location.search
 }
 },400)
}
