const err=new URLSearchParams(location.search).get('error')
if(err)document.getElementById('reason').textContent=err==='429'?'Too many attempts. Try again in 15 minutes.':'Check your password and current code. Use a fresh code for each sign-in.'
