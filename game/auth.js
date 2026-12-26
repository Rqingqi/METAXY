let register=true
function account(){
 main.className='account'
 main.style.backgroundImage='url(Demo-Art01/BirthA/Sky.png)'
 main.innerHTML='<header>✦<h1>metaxy</h1></header><article><h2>'+(register?'创建账号':'欢迎回来')+'</h2><form><label>账号<input name="user" required autocomplete="username" pattern="[A-Za-z0-9_]{3,24}" placeholder="3–24 位字母、数字或下划线"></label><label>密码<input type="password" name="password" required minlength="8" maxlength="128" autocomplete="'+(register?'new':'current')+'-password" placeholder="至少 8 位"></label>'+(register?'<label>确认密码<input type="password" required name="again" autocomplete="new-password" placeholder="再输入一次密码"></label>':'')+'<div role="alert" id="error"></div><button class="on" type="submit">'+(register?'注册并开始':'登录并继续')+'</button></form><button data-action="switch">'+(register?'已有账号？登录':'创建新账号')+'</button></article>'
}
document.querySelector("main").onsubmit=e=>{if(e.target.id==="talk")return talk(e)
 e.preventDefault()
 const {user,password,again}=Object.fromEntries(new FormData(e.target))
 if(register&&password!==again){$('error').textContent='两次输入的密码不一致';return}
 send(register?'register':'login',{user,password})
}



