// Endereços dos serviços (troque aqui se mudar as portas)
const API = { livros: 'http://localhost:8081', membros: 'http://localhost:8082', emprestimos: 'http://localhost:8083' };
const MSG = { 401: 'Usuário ou senha incorretos.', 404: 'Registro não encontrado.', 409: 'Esta operação não é possível: há um empréstimo em aberto ou ele já foi devolvido.', 503: 'Um dos serviços está fora do ar. Tente novamente em instantes.' };
let livros = [], membros = [], emprestimos = [];
let filtro = 'todos';
let visiveis = 20; // livros mostrados no catálogo
let favoritos = new Map(); // título|autor -> id do favorito
const chave = l => (l.titulo + '|' + l.autor).toLowerCase();

const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const data = d => d ? d.split('-').reverse().join('/') : '';
const foto = s => (s && (s.startsWith('data:image/') || s.startsWith('https://covers.openlibrary.org/'))) ? esc(s) : '';
const hue = id => (id * 67) % 360;

function toast(texto, erro) {
  const t = $('#toast'); t.textContent = texto; t.className = erro ? 'err' : '';
  t.style.display = 'block'; clearTimeout(t._t); t._t = setTimeout(() => t.style.display = 'none', 4000);
}

async function req(url, method = 'GET', body) {
  let r;
  try {
    r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error('Não consegui conectar. Confira se os serviços estão rodando.'); }
  if (!r.ok) throw new Error(MSG[r.status] || 'Erro ' + r.status);
  return r.status === 204 ? null : r.json();
}

// Reduz e recorta a imagem escolhida para caber no tamanho pedido (o arquivo enviado fica pequeno)
function reduzir(file, w, h) {
  return new Promise((ok, falha) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const s = Math.max(w / img.width, h / img.height), dw = img.width * s, dh = img.height * s;
      c.getContext('2d').drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => falha(new Error('Não consegui ler essa imagem.'));
    img.src = url;
  });
}
const lerFoto = (form, w, h) => form.imagem.files[0] ? reduzir(form.imagem.files[0], w, h) : Promise.resolve(null);
