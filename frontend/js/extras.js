// Contas, pedidos de empréstimo, resenhas e Open Library
let sessao = JSON.parse(sessionStorage.getItem('sessao') || 'null');
const cliente = () => sessao?.papel === 'CLIENTE';

function entrar(s) {
  sessao = s;
  sessionStorage.setItem('sessao', JSON.stringify(s));
  document.body.classList.toggle('cliente', cliente());
  $('#login').hidden = true;
  $('#ola').textContent = 'Olá, ' + s.nome;
  document.querySelector('[data-tab=livros]').click();
}
$('#f-login').onsubmit = async ev => {
  ev.preventDefault();
  const f = ev.target;
  $('#erro-login').textContent = '';
  try {
    const s = await req(API.membros + '/login', 'POST', { usuario: f.usuario.value, senha: f.senha.value });
    f.reset(); entrar(s);
  } catch (e) { $('#erro-login').textContent = e.message; }
};
$('#f-conta').onsubmit = async ev => {
  ev.preventDefault();
  const f = ev.target;
  try {
    const s = await req(API.membros + '/cadastro', 'POST',
      { nome: f.nome.value, email: f.email.value, senha: f.senha.value });
    f.closest('dialog').close(); entrar(s);
  } catch (e) { f.querySelector('.erro').textContent = e.message.includes('409') || e.message.startsWith('Esta') ? 'Este e-mail já está cadastrado.' : e.message; }
};
$('#sair').onclick = () => { sessionStorage.removeItem('sessao'); location.reload(); };

// Data local no formato AAAA-MM-DD
const hoje = () => new Date().toLocaleDateString('sv-SE');

// Chamada ao final de desenhar()
function extras() {
  document.querySelectorAll('#l-livros .acoes').forEach(a => {
    const id = +a.querySelector('[data-editar]').dataset.id;
    const l = livros.find(x => x.id === id);
    a.insertAdjacentHTML('beforeend', `<button class="sm" data-resenhas="${id}">Resenhas</button>` +
      (cliente() ? `<button class="sm" data-favorito="${id}">${favoritos.has(chave(l)) ? '♥ Favorito' : '♡ Favoritar'}</button>` : '') +
      (cliente() && l.disponivel ? `<button class="sm" data-solicitar="${id}">Solicitar</button>` : ''));
  });
  const lista = emprestimos.filter(e => !cliente() || e.membroId === sessao.id).reverse();
  $('#l-emp').innerHTML = lista.map(e => {
    const l = livros.find(x => x.id === e.livroId), m = membros.find(x => x.id === e.membroId);
    const estado = e.status === 'PENDENTE' ? 'Aguardando aprovação' : e.status === 'REJEITADO' ? 'Rejeitado'
      : e.dataDevolucao ? 'Devolvido em ' + data(e.dataDevolucao)
      : !e.dataPrevista ? 'Em aberto' : (e.dataPrevista < hoje() ? 'Atrasado desde ' : 'Devolver até ') + data(e.dataPrevista);
    const atraso = !e.dataDevolucao && e.dataPrevista && e.dataPrevista < hoje();
    const botoes = cliente() ? '' : e.status === 'PENDENTE'
      ? `<button class="sm" data-aprovar="${e.id}">Aprovar</button><button class="sm" data-rejeitar="${e.id}">Rejeitar</button>`
      : e.status !== 'REJEITADO' && !e.dataDevolucao ? `<button class="sm" data-devolver="${e.id}">Devolver</button>` : '';
    const crud = cliente() ? '' : `<button class="sm" data-mudar="${e.id}">Editar</button><button class="sm" data-apagar="${e.id}">Excluir</button>`;
    return `<div class="row"><div class="info"><b>${esc(l?.titulo || 'Livro #' + e.livroId)}</b><br>
      <small>${esc(m?.nome || 'Membro #' + e.membroId)}</small></div><span class="tag ${atraso ? 'atraso' : 'busy'}">${estado}</span>${botoes}${crud}</div>`;
  }).join('') || '<p class="empty">Nenhum empréstimo.</p>';
}

$('#l-emp').addEventListener('click', ev => {
  const { aprovar, rejeitar } = ev.target.dataset;
  if (!aprovar && !rejeitar) return;
  enviar(() => req(`${API.emprestimos}/emprestimos/${aprovar || rejeitar}/${aprovar ? 'aprovar' : 'rejeitar'}`, 'POST'),
    aprovar ? 'Pedido aprovado.' : 'Pedido rejeitado.');
});

let livroAberto;
async function verResenhas() {
  const lista = await req(`${API.livros}/resenhas?livroId=${livroAberto}`);
  const media = lista.reduce((s, r) => s + r.estrelas, 0) / lista.length;
  $('#l-resenhas').innerHTML = lista.length
    ? `<p>Média: <b>${media.toFixed(1)}</b> ★</p>` + lista.map(r =>
      `<div class="row"><div class="info"><b>${esc(r.autor)}</b> ${'★'.repeat(r.estrelas)}<br><small>${esc(r.comentario)}</small></div></div>`).join('')
    : '<p class="empty">Ainda sem resenhas.</p>';
}
$('#l-livros').addEventListener('click', ev => {
  const { resenhas, solicitar } = ev.target.dataset;
  if (solicitar) {
    if (emprestimos.some(e => e.membroId === sessao.id && e.livroId === +solicitar && !e.dataDevolucao && e.status !== 'REJEITADO'))
      return toast('Você já tem um pedido ou empréstimo deste livro.', true);
    enviar(() => req(API.emprestimos + '/emprestimos/solicitacoes', 'POST', { livroId: +solicitar, membroId: sessao.id }), 'Pedido enviado.');
  }
  if (resenhas) {
    livroAberto = +resenhas;
    $('#f-resenha').hidden = !cliente();
    $('#m-resenhas').showModal();
    verResenhas().catch(e => toast(e.message, true));
  }
});
// o fechamento padrão dos modais espera um botão .go e um título fixo; este modal já tem os dois
$('#f-resenha').onsubmit = async ev => {
  ev.preventDefault();
  const f = ev.target;
  try {
    await req(API.livros + '/resenhas', 'POST', { livroId: livroAberto, membroId: sessao.id, autor: sessao.nome,
      estrelas: +f.estrelas.value, comentario: f.comentario.value });
    f.reset(); await verResenhas();
  } catch (e) { toast(e.message, true); }
};
$('#m-resenhas').onclose = () => $('#f-resenha').reset();

// Editar e excluir empréstimos
let empAberto;
$('#m-emp').onclose = null;
$('#l-emp').addEventListener('click', ev => {
  const { mudar, apagar } = ev.target.dataset;
  if (apagar && confirm('Excluir este empréstimo?'))
    enviar(() => req(`${API.emprestimos}/emprestimos/${apagar}`, 'DELETE'), 'Empréstimo excluído.');
  if (!mudar) return;
  empAberto = emprestimos.find(e => e.id === +mudar);
  const opcoes = (lista, campo, atual) => lista.map(x =>
    `<option value="${x.id}" ${x.id === atual ? 'selected' : ''}>${esc(x[campo])}</option>`).join('');
  const f = $('#f-editar-emp');
  f.livroId.innerHTML = opcoes(livros, 'titulo', empAberto.livroId);
  f.membroId.innerHTML = opcoes(membros, 'nome', empAberto.membroId);
  $('#m-emp').showModal();
});
$('#f-editar-emp').onsubmit = ev => {
  ev.preventDefault();
  const f = ev.target;
  const corpo = { livroId: +f.livroId.value, membroId: +f.membroId.value };
  $('#m-emp').close();
  enviar(() => req(`${API.emprestimos}/emprestimos/${empAberto.id}`, 'PUT', corpo), 'Empréstimo alterado.');
};

// O catálogo é alimentado pela Open Library e salvo no banco local
async function importar(busca, limite) {
  const existentes = new Set((await req(API.livros + '/livros')).map(chave));
  const r = await req(`https://openlibrary.org/search.json?limit=${limite}&fields=title,author_name,cover_i&q=${encodeURIComponent(busca)}`);
  let novos = 0;
  for (const d of r.docs) {
    const livro = { titulo: d.title.slice(0, 250), autor: d.author_name?.[0] || 'Autor desconhecido',
      imagem: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null };
    if (existentes.has(chave(livro))) continue;
    await req(API.livros + '/livros', 'POST', livro);
    existentes.add(chave(livro));
    novos++;
  }
  return novos;
}
$('#mais').onclick = async ev => {
  const q = $('#busca').value.trim();
  if (!q) return toast('Digite um título ou autor na busca.', true);
  ev.target.disabled = true;
  try { toast(`${await importar(q, 20)} livro(s) novo(s) no catálogo.`); await carregar(); }
  catch (e) { toast(e.message, true); }
  ev.target.disabled = false;
};

// Favoritos
async function verFavoritos() {
  const todos = await req(API.livros + '/desejos');
  favoritos = new Map(todos.filter(d => d.favorito && d.membroId === sessao.id).map(d => [chave(d), d.id]));
  desenhar();
}
$('#l-livros').addEventListener('click', async ev => {
  const id = ev.target.dataset.favorito;
  if (!id) return;
  const l = livros.find(x => x.id === +id);
  try {
    const marcado = favoritos.get(chave(l));
    if (marcado) await req(`${API.livros}/desejos/${marcado}/desfavoritar`, 'POST');
    else await req(API.livros + '/desejos/favoritar', 'POST',
      { membroId: sessao.id, titulo: l.titulo, autor: l.autor, imagem: l.imagem?.startsWith('https') ? l.imagem : null });
    await verFavoritos();
  } catch (e) { toast(e.message, true); }
});

// Aba com os livros que têm avaliações
async function verAvaliados() {
  const resenhas = await req(API.livros + '/resenhas');
  const lista = livros.map(l => {
    const notas = resenhas.filter(r => r.livroId === l.id).map(r => r.estrelas);
    return { l, total: notas.length, media: notas.reduce((a, b) => a + b, 0) / notas.length };
  }).filter(x => x.total).sort((a, b) => b.media - a.media);
  $('#l-avaliados').innerHTML = lista.map(({ l, total, media }) => `<article class="item">${capa(l)}<div class="corpo">
    <b>${esc(l.titulo)}</b><small>${esc(l.autor)}</small><p>★ ${media.toFixed(1)} (${total})</p>
    <button class="sm" data-resenhas="${l.id}">Ver resenhas</button></div></article>`).join('')
    || '<p class="empty">Nenhum livro avaliado ainda.</p>';
}
const atualizarAvaliados = () => verAvaliados().catch(e => toast(e.message, true));
document.querySelector('[data-tab=avaliados]').addEventListener('click', atualizarAvaliados);
$('#l-avaliados').onclick = ev => {
  const id = ev.target.dataset.resenhas;
  if (!id) return;
  livroAberto = +id;
  $('#f-resenha').hidden = !cliente();
  $('#m-resenhas').showModal();
  verResenhas().catch(e => toast(e.message, true));
};
$('#m-resenhas').addEventListener('close', atualizarAvaliados);

// Ao entrar: carrega favoritos e, na primeira vez, importa o catálogo
const entrarBase = entrar;
entrar = async s => {
  entrarBase(s);
  try {
    if (!localStorage.getItem('catalogo100')) {
      toast('Importando livros da Open Library...');
      await importar('subject:classic_literature', 100);
      localStorage.setItem('catalogo100', 'sim');
    }
    await carregar();
    if (cliente()) await verFavoritos();
  } catch (e) { toast(e.message, true); }
};

// Paginação do catálogo
$('#ver-mais').onclick = () => { visiveis += 20; desenhar(); };
$('#busca').addEventListener('input', () => { visiveis = 20; desenhar(); });
$('#filtros').addEventListener('click', () => { visiveis = 20; desenhar(); });

// Página do livro, aberta pela fileira "Adicionados recentemente"
let detalheAtual;
async function buscarDescricao(l) {
  const base = 'https://openlibrary.org/search.json?limit=5&fields=key,first_publish_year,first_sentence&title=' + encodeURIComponent(l.titulo);
  let docs = (await req(base + '&author=' + encodeURIComponent(l.autor))).docs;
  if (!docs.length) docs = (await req(base)).docs; // autor escrito de outro jeito
  const ano = docs[0]?.first_publish_year;
  // Nem toda edição tem descrição: tenta os primeiros resultados
  for (const d of docs) {
    try {
      const obra = await req(`https://openlibrary.org${d.key}.json`);
      const texto = typeof obra.description === 'string' ? obra.description : obra.description?.value;
      if (texto) return { ano, texto: resumir(texto) };
    } catch { /* tenta o próximo */ }
  }
  const frase = docs.find(d => d.first_sentence)?.first_sentence[0];
  return { ano, texto: frase && 'Primeira frase do livro: ' + resumir(frase) };
}
// Descrição breve: sem links da Open Library e com no máximo uns 600 caracteres
function resumir(t) {
  t = t.split(/\n-{3,}|\(\[source|\[source/i)[0].replace(/\[([^\]]+)\](\([^)]*\)|\[\d+\])/g, '$1').trim();
  return t.length > 600 ? t.slice(0, 600).replace(/\s+\S*$/, '') + '...' : t;
}
async function abrirLivro(id) {
  const l = livros.find(x => x.id === id);
  detalheAtual = id;
  document.querySelectorAll('main section').forEach(s => s.hidden = s.id !== 'detalhe');
  $('#detalhe').innerHTML = `<p><button class="sm" data-voltar>← Voltar ao catálogo</button></p>
    <div class="card ficha">${capa(l)}<div>
      <h2>${esc(l.titulo)}</h2><p><b>Autor:</b> ${esc(l.autor)}<br><b>Ano de publicação:</b> <span id="d-ano">buscando...</span></p>
      <span class="tag ${l.disponivel ? 'ok' : 'busy'}">${l.disponivel ? 'Disponível' : 'Emprestado'}</span>
      <p id="d-texto">Buscando descrição...</p>
      <button class="sm" data-resenhas="${id}">Resenhas</button>
    </div></div>`;
  scrollTo(0, 0);
  let info = {};
  try { info = await buscarDescricao(l); } catch { /* sem internet ou sem resposta */ }
  if (detalheAtual !== id) return;
  $('#d-texto').textContent = info.texto || 'Descrição não disponível para este livro.';
  $('#d-ano').textContent = info.ano || 'não informado';
}
$('#recentes').onclick = ev => {
  const alvo = ev.target.closest('[data-livro]');
  if (alvo) abrirLivro(+alvo.dataset.livro);
};
$('#detalhe').onclick = ev => {
  if (ev.target.hasAttribute('data-voltar')) return document.querySelector('[data-tab=livros]').click();
  const id = ev.target.dataset.resenhas;
  if (!id) return;
  livroAberto = +id;
  $('#f-resenha').hidden = !cliente();
  $('#m-resenhas').showModal();
  verResenhas().catch(e => toast(e.message, true));
};

// Clicar na capa ou no título abre a descrição (catálogo e avaliados)
['#l-livros', '#l-avaliados'].forEach(lista => $(lista).addEventListener('click', ev => {
  if (!ev.target.closest('.capa, .corpo > b')) return;
  const botao = ev.target.closest('.item')?.querySelector('[data-resenhas]');
  if (botao) abrirLivro(+botao.dataset.resenhas);
}));

if (sessao) entrar(sessao);
