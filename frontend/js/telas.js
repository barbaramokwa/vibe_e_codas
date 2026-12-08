async function carregar() {
  const pedidos = { livros: '/livros', membros: '/membros', emprestimos: '/emprestimos' };
  const res = await Promise.allSettled(Object.entries(pedidos).map(([k, p]) => req(API[k] + p)));
  Object.keys(pedidos).forEach((k, i) => $('#s-' + k).className = res[i].status === 'fulfilled' ? 'ok' : 'off');
  if (res[0].status === 'fulfilled') livros = res[0].value;
  if (res[1].status === 'fulfilled') membros = res[1].value;
  if (res[2].status === 'fulfilled') emprestimos = res[2].value;
  desenhar();
}

const capa = (l, cls = '') => foto(l.imagem)
  ? `<img class="capa ${cls}" src="${foto(l.imagem)}" alt="Capa de ${esc(l.titulo)}">`
  : `<div class="capa gerada ${cls}" style="--h:${hue(l.id)}">${esc(l.titulo)}</div>`;
const iniciais = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();

function desenhar() {
  const q = $('#busca').value.trim().toLowerCase();
  const lista = livros.filter(l => (l.titulo + ' ' + l.autor).toLowerCase().includes(q) &&
    (filtro === 'todos' || (filtro === 'favoritos' ? favoritos.has(chave(l)) : (filtro === 'livres') === l.disponivel)));
  $('#ver-mais').hidden = lista.length <= visiveis;
  $('#l-livros').innerHTML = lista.length ? lista.slice(0, visiveis).map(l => `
    <article class="item">${capa(l)}
      <div class="corpo"><b>${esc(l.titulo)}</b><small>${esc(l.autor)}</small>
      <span class="tag ${l.disponivel ? 'ok' : 'busy'}">${l.disponivel ? 'Disponível' : 'Emprestado'}</span>
      <div class="acoes"><button class="sm" data-editar="livros" data-id="${l.id}">Editar</button><button class="sm" data-excluir="livros" data-id="${l.id}">Excluir</button></div></div>
    </article>`).join('') : `<p class="empty">${livros.length ? 'Nenhum livro encontrado para essa busca.' : 'O catálogo está vazio. Cadastre o primeiro livro acima.'}</p>`;

  $('#recentes').innerHTML = livros.length ? [...livros].sort((a, b) => b.id - a.id).slice(0, 12).map(l => `<button type="button" class="abrir" data-livro="${l.id}" aria-label="Ver ${esc(l.titulo)}">${capa(l)}</button>`).join('')
    : '<p class="empty">Nada por aqui ainda.</p>';

  const qm = $('#busca-membro').value.trim().toLowerCase();
  const pessoas = membros.filter(m => (m.nome + ' ' + m.email).toLowerCase().includes(qm));
  const abertos = emprestimos.filter(e => !e.dataDevolucao).length;
  $('#stats').innerHTML = [['Livros no acervo', livros.length], ['Disponíveis', livros.filter(l => l.disponivel).length],
    ['Membros', membros.length], ['Empréstimos em aberto', abertos]]
    .map(([t, n]) => `<div><b>${n}</b>${t}</div>`).join('');

  $('#l-membros').innerHTML = pessoas.length ? pessoas.map(m => `
    <article class="item pessoa">
      ${foto(m.imagem) ? `<img class="avatar" src="${foto(m.imagem)}" alt="Foto de ${esc(m.nome)}">`
        : `<div class="avatar gerada" style="--h:${hue(m.id + 3)}">${esc(iniciais(m.nome))}</div>`}
      <b>${esc(m.nome)}</b><small>${esc(m.email)}</small>
      <div class="acoes"><button class="sm" data-editar="membros" data-id="${m.id}">Editar</button><button class="sm" data-excluir="membros" data-id="${m.id}">Excluir</button></div>
    </article>`).join('') : `<p class="empty">${membros.length ? 'Nenhum membro encontrado.' : 'Nenhum membro ainda. Cadastre o primeiro acima.'}</p>`;

  const livres = livros.filter(l => l.disponivel);
  $('#sel-livro').innerHTML = livres.map(l => `<option value="${l.id}">${esc(l.titulo)}</option>`).join('');
  $('#sel-membro').innerHTML = membros.map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join('');
  $('#btn-emp').disabled = !livres.length || !membros.length;

  const livro = id => livros.find(l => l.id === id) || { id, titulo: 'Livro #' + id };
  const nomeM = id => (membros.find(m => m.id === id) || {}).nome || 'Membro #' + id;
  $('#l-emp').innerHTML = emprestimos.length ? [...emprestimos].reverse().map(e => `
    <div class="row">${capa(livro(e.livroId), 'mini')}
      <div class="info"><b>${esc(livro(e.livroId).titulo)}</b><br><small>${esc(nomeM(e.membroId))}, retirado em ${data(e.dataEmprestimo)}</small></div>
      ${e.dataDevolucao
        ? `<span class="tag ok">Devolvido em ${data(e.dataDevolucao)}</span>`
        : `<span class="tag busy">Em aberto</span><button class="sm" data-devolver="${e.id}">Devolver</button>`}
    </div>`).join('') : '<p class="empty">Nenhum empréstimo registrado.</p>';
  if (typeof extras === 'function') extras();
}
