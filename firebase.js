// Conecta la página con Firebase usando un código de invitación (mismas parejas que la app Android).
(() => {
  const CONFIG = { apiKey: 'AIzaSyBsWeUbLJhaUj-jx2v--vdWi2Zx63-Znw0', authDomain: 'nosotros-app-5ed64.firebaseapp.com', projectId: 'nosotros-app-5ed64' };
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const get = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const put = (k, v) => localStorage.setItem(k, v);
  const slug = n => n.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 20);
  let listo;

  function panel(html) {
    let d = document.getElementById('puerta');
    if (!d) { d = document.createElement('div'); d.id = 'puerta'; document.body.append(d) }
    d.style.cssText = 'position:fixed;inset:0;z-index:10;background:var(--bg);display:grid;place-items:center;padding:16px';
    d.innerHTML = '<div class="card" style="width:min(380px,100%)">' + html + '</div>';
    return d;
  }

  async function entrar() {
    const [a, au, fs] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => import(SDK + f)));
    const app = a.initializeApp(CONFIG), auth = au.getAuth(app), store = fs.getFirestore(app);
    await auth.authStateReady();
    const uid = (auth.currentUser || (await au.signInAnonymously(auth)).user).uid;
    let code = get('rincon-code'), nombre = get('rincon-nombre');

    if (!code || !nombre) await new Promise(ok => {
      const d = panel(`<h2>Nuestro rincón 💜</h2>
        <input id="pn" placeholder="Tu nombre (igual en todos tus dispositivos)" maxlength="20">
        <input id="pc" placeholder="Código de invitación" maxlength="8" style="text-transform:uppercase">
        <button id="unir">Entrar con código</button> <button id="crear" class="sec">Crear código nuevo</button>
        <p class="mut" id="pe" role="status"></p>`);
      const $ = i => d.querySelector('#' + i);
      $('pc').value = (location.hash.match(/^#join=([A-Z2-9]{8})$/) || [])[1] || '';
      const hacer = async crear => {
        const n = $('pn').value.trim(), e = $('pe');
        if (!slug(n)) return e.textContent = 'Escribe tu nombre.';
        try {
          let c = $('pc').value.trim().toUpperCase();
          if (crear) {
            const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            c = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => abc[x % 32]).join('');
            await fs.setDoc(fs.doc(store, 'couples', c), { members: [uid] });
          } else {
            if (!/^[A-Z2-9]{8}$/.test(c)) return e.textContent = 'El código tiene 8 letras o números.';
            const ref = fs.doc(store, 'couples', c), s = await fs.getDoc(ref);
            if (!s.exists()) return e.textContent = 'Ese código no existe.';
            if (!s.data().members.includes(uid)) await fs.updateDoc(ref, { members: [...s.data().members, uid] });
          }
          put('rincon-code', code = c); put('rincon-nombre', nombre = n); d.remove(); ok();
        } catch (err) { e.textContent = 'No se ha podido entrar. Puede que el código esté completo o que falten las reglas de Firebase.' }
      };
      $('unir').onclick = () => hacer(false);
      $('crear').onclick = () => hacer(true);
    });

    const boton = document.createElement('button');
    boton.textContent = 'Invitar 💌';
    boton.style.cssText = 'position:fixed;top:12px;right:12px;z-index:5';
    boton.onclick = () => {
      const link = location.origin + location.pathname + '#join=' + code;
      const d = panel(`<h2>Código: ${code}</h2><p class="mut">Pásaselo solo a tu pareja. También sirve para tus otros dispositivos.</p>
        <input readonly value="${link}"><button id="cop">Copiar enlace</button> <button id="cer" class="sec">Cerrar</button>`);
      d.querySelector('#cop').onclick = () => navigator.clipboard.writeText(link).then(() => d.querySelector('#cop').textContent = 'Copiado', () => d.querySelector('input').select());
      d.querySelector('#cer').onclick = () => d.remove();
    };
    document.body.append(boton);

    const full = p => 'couples/' + code + '/' + p;
    const fallo = e => e;
    // Las notas y la regla sin compartir se quedan solo en este dispositivo.
    const privado = () => ({
      set: async v => put('rincon-priv', JSON.stringify(v)),
      onSnapshot: next => setTimeout(() => {
        const v = JSON.parse(get('rincon-priv') || 'null') || { nombre };
        next({ exists: true, data: () => v, metadata: { fromCache: false } });
      })
    });
    const doc = p => p.startsWith('data/') ? privado() : {
      set: v => fs.setDoc(fs.doc(store, full(p)), v),
      delete: () => fs.deleteDoc(fs.doc(store, full(p))),
      onSnapshot: (next, err = fallo) => fs.onSnapshot(fs.doc(store, full(p)), { includeMetadataChanges: true },
        s => next({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata }), err)
    };
    const collection = c => ({
      doc: id => doc(c + '/' + id),
      onSnapshot: (next, err = fallo) => fs.onSnapshot(fs.collection(store, full(c)), { includeMetadataChanges: true },
        q => next({ metadata: q.metadata, docs: q.docs.map(d => ({ id: d.id, data: () => d.data() })) }), err)
    });
    const leer = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b) });
    return {
      db: { doc, collection },
      user: { id: async () => slug(nombre) },
      // Las fotos van comprimidas dentro de la base de datos (no hace falta plan de pago).
      assets: { upload: async b => ({ url: await leer(b) }), delete: async () => {} }
    };
  }

  window.claude = {
    use: async n => {
      try { return (await (listo ||= entrar()))[n] }
      catch (e) { document.getElementById('puerta')?.remove(); return null }
    }
  };
})();
