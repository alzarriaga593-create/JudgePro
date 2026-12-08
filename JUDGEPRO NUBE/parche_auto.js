// PARCHE V3 - REEMPLAZA TODO EL ARCHIVO ANTERIOR
(function(){
  console.log('Parche V3 cargado');

  function getCompId(){
    try{ return localStorage.getItem('judgepro_competencia_activa_id') || ''; }catch(e){ return ''; }
  }
  function getCategoriaActual(){
    try{
      var t = JSON.parse(localStorage.getItem('bw_tarima_activa')||'null');
      if(t && t.categoria) return t.categoria;
      if(t && t.nombreTarima) return t.nombreTarima;
    }catch(e){}
    return '';
  }

  // Borra TODO lo que hace que vuelvan los votos viejos
  async function limpiarTodo(){
    console.log('Limpiando votos viejos...');
    // 1. Local
    try{
      // No borramos bw_base_datos completo, solo votos y puntuación activa
      var aBorrar = ['afpp_vot','bw_puntuacion_activa','bw_tarima_activa'];
      aBorrar.forEach(function(base){
        localStorage.removeItem(base);
        Object.keys(localStorage).forEach(function(k){
          if(k.indexOf(base)===0) localStorage.removeItem(k);
        });
      });
      if(typeof window.votos !== 'undefined') window.votos = {};
      try{ votos = {}; }catch(e){}
    }catch(e){}

    // 2. Nube - borra por competencia, SIN filtrar por categoria
    // Porque tu tabla no tiene columna categoria
    try{
      if(window._sb){
        var cid = getCompId();
        if(cid){
          await window._sb.from('votos').delete().eq('competencia_id', cid);
          await window._sb.from('votos_jueces').delete().eq('competencia_id', cid);
          // Si tu tabla se llama distinto, prueba también estas:
          await window._sb.from('tarima_activa').update({sesion_id:null}).eq('competencia_id', cid);
        }
      }
    }catch(e){ console.log('Error borrando nube', e); }
  }

  var esMaster = !!document.getElementById('serverStatus');

  if(esMaster){
    var ultimaCat = getCategoriaActual();

    // Cada 3 seg revisa si cambiaste de categoría
    setInterval(async function(){
      var catAhora = getCategoriaActual();
      if(!catAhora) return;
      if(catAhora !== ultimaCat){
        console.log('Cambio de categoria detectado:', ultimaCat, '->', catAhora);
        ultimaCat = catAhora;
        await limpiarTodo();
        // Crea sesión nueva para que el juez se entere
        var nuevaSesion = 'SES-' + Date.now();
        localStorage.setItem('judgepro_sesion_activa', nuevaSesion);
        localStorage.setItem('judgepro_categoria_compitiendo', catAhora);
        location.reload();
      }
    }, 3000);

    // Botón RESET VOTOS - ahora sí borra de verdad
    document.addEventListener('click', async function(e){
      var t = (e.target.innerText||'').toUpperCase();
      if(t.indexOf('RESET')>=0 && t.indexOf('VOTOS')>=0){
        e.preventDefault();
        e.stopPropagation();
        await limpiarTodo();
        // Crea sesión nueva para que el juez también se limpie
        localStorage.setItem('judgepro_sesion_activa', 'SES-' + Date.now());
        location.reload();
      }
      if(t.indexOf('VOLVER')>=0 && t.indexOf('TARIMA')>=0){
        // Al volver, limpia para la próxima
        await limpiarTodo();
      }
    }, true);

  } else {
    // LADO JUEZ
    var sesionJuez = localStorage.getItem('judgepro_sesion_activa') || '';
    setInterval(async function(){
      try{
        if(!window._sb) return;
        var cid = getCompId();
        var q = window._sb.from('tarima_activa').select('*').limit(1);
        if(cid) q = q.eq('competencia_id', cid);
        var res = await q.maybeSingle();
        var dato = res.data;
        if(!dato) return;
        // Si la sesión cambió, el juez se limpia y recarga
        if(dato.sesion_id && dato.sesion_id !== sesionJuez){
          sesionJuez = dato.sesion_id;
          localStorage.setItem('judgepro_sesion_activa', dato.sesion_id);
          localStorage.removeItem('afpp_vot');
          location.reload();
        }
      }catch(e){}
    }, 3000);
  }
})();