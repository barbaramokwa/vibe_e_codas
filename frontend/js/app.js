async function enviar(fn, ok) {
  try { await fn(); toast(ok); } catch (e) { toast(e.message, true); }
  carregar();
}

// Cadastro em modal: só fecha e limpa se der certo
async function cadastrar(ev, url, montar, ok) {
  ev.preventDefault();
  const f = ev.target, botao = f.querySelector('.go'), erro = f.querySelector('.erro');
  botao.disabled = true; erro.textContent = '';
  try {
    const id = f.dataset.id;
    await req(id ? `${url}/${id}` : url, id ? 'PUT' : 'POST', await montar(f));
    f.closest('dialog').close(); toast(id ? 'Alterações salvas.' : ok); carregar();
  } catch (e) { erro.textContent = e.message; }
  botao.disabled = false;
}
$('#f-livro').onsubmit = ev => cadastrar(ev, API.livros + '/livros',
  async f => ({ titulo: f.titulo.value, autor: f.autor.value, imagem: await lerFoto(f, 240, 360) }), 'Livro cadastrado.');
$('#f-membro').onsubmit = ev => cadastrar(ev, API.membros + '/membros',
  async f => ({ nome: f.nome.value, email: f.email.value, imagem: await lerFoto(f, 160, 160) }), 'Membro cadastrado.');
document.querySelectorAll('[data-abrir]').forEach(b => b.onclick = () => $('#' + b.dataset.abrir).showModal());
document.querySelectorAll('[data-fechar]').forEach(b => b.onclick = () => b.closest('dialog').close());

// Ao fechar, o modal volta ao modo de cadastro
document.querySelectorAll('dialog').forEach(d => d.onclose = () => {
  const f = d.querySelector('form');
  f.reset(); delete f.dataset.id; f.querySelector('.erro').textContent = '';
  d.querySelector('h2').textContent = d.getAttribute('aria-label');
  f.querySelector('.go').textContent = d.getAttribute('aria-label');
});

function acaoDoCartao(ev) {
  const { editar, excluir, id } = ev.target.dataset;
  const tipo = editar || excluir;
  if (!tipo) return;
  const item = (tipo === 'livros' ? livros : membros).find(x => x.id === +id);
  if (excluir) {
    if (confirm(`Excluir "${item.titulo || item.nome}"?`))
      enviar(() => req(`${API[tipo]}/${tipo}/${id}`, 'DELETE'), 'Excluído.');
    return;
  }
  const d = $(tipo === 'livros' ? '#m-livro' : '#m-membro'), f = d.querySelector('form');
  f.dataset.id = id;
  (tipo === 'livros' ? ['titulo', 'autor'] : ['nome', 'email']).forEach(c => f.elements[c].value = item[c]);
  d.querySelector('h2').textContent = tipo === 'livros' ? 'Editar livro' : 'Editar membro';
  f.querySelector('.go').textContent = 'Salvar alterações';
  d.showModal();
}
$('#l-livros').onclick = acaoDoCartao;
$('#l-membros').onclick = acaoDoCartao;

$('#filtros').onclick = ev => {
  if (!ev.target.dataset.f) return;
  filtro = ev.target.dataset.f;
  document.querySelectorAll('#filtros button').forEach(b => b.setAttribute('aria-pressed', b === ev.target));
  desenhar();
};
$('#busca-membro').oninput = desenhar;

// Mural de capas da tela de login
const TITULOS = ['Dom Casmurro', 'Emma', 'Iracema', 'Drácula', 'O Cortiço', 'Persuasão', 'Frankenstein', 'Senhora', 'Hamlet', 'Os Maias', 'Odisseia'];
$('#mural').innerHTML = Array.from({ length: 70 }, (_, i) =>
  `<div class="capa gerada" style="--h:${hue(i)}">${TITULOS[i % TITULOS.length]}</div>`).join('');

$('#f-emp').onsubmit = ev => { ev.preventDefault(); const f = ev.target;
  enviar(() => req(API.emprestimos + '/emprestimos', 'POST', { livroId: +f.livroId.value, membroId: +f.membroId.value }), 'Livro emprestado.'); };
$('#l-emp').onclick = ev => { const id = ev.target.dataset.devolver;
  if (id) enviar(() => req(`${API.emprestimos}/emprestimos/${id}/devolucao`, 'POST'), 'Livro devolvido.'); };
$('#busca').oninput = desenhar;

document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-selected', x === b));
  document.querySelectorAll('main section').forEach(s => s.hidden = s.id !== b.dataset.tab);
  carregar();
});

// Fundo animado: um nas páginas e uma cópia na tela de login
const fundo = document.createElement('div');
fundo.className = 'fundo';
fundo.setAttribute('aria-hidden', 'true');
fundo.innerHTML = '<div class="sombra-viva"></div><div class="sombra-viva"></div><div class="onda"></div><div class="onda dois"></div>' +
  Array.from({ length: 14 }, (_, i) =>
    `<div class="livro" style="left:${(i * 37) % 97}%;animation-duration:${30 + (i % 5) * 7}s;animation-delay:-${i * 6}s"></div>`).join('');
document.body.prepend(fundo);
$('#login .sombra').after(fundo.cloneNode(true));

// Tema claro/escuro: o botão aparece no login e nas páginas, e a escolha fica salva
const botaoTema = document.createElement('button');
botaoTema.id = 'tema';
botaoTema.type = 'button';
botaoTema.className = 'sm';
function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  botaoTema.textContent = tema === 'claro' ? 'Tema escuro' : 'Tema claro';
}
botaoTema.onclick = () => {
  const novo = document.documentElement.dataset.tema === 'claro' ? 'escuro' : 'claro';
  localStorage.setItem('tema', novo);
  aplicarTema(novo);
};
document.body.append(botaoTema);
aplicarTema(localStorage.getItem('tema') || 'escuro');
