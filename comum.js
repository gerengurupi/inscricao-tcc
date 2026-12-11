// Funções usadas pela página do aluno e pela área do gestor.

/** Chama o servidor. Tenta de novo se a resposta se perder (todas as ações podem repetir, menos as de SEM_REPETIR). */
var SEM_REPETIR = ['criarSenha', 'enviarCoordenacao', 'trocarSenha'];
function api(acao, dados, tentativa) {
  var url = (window.TCC_CONFIG || {}).api;
  tentativa = tentativa || 0;
  if (!url || /COLE_AQUI/.test(url)) return Promise.reject(new Error('O endereço do servidor ainda não foi configurado (arquivo config.js).'));
  var ctrl = new AbortController();
  var limite = setTimeout(function () { ctrl.abort(); }, /^(enviar|enviarCoordenacao|arquivos)$/.test(acao) ? 180000 : 45000);
  return fetch(url, { method: 'POST', body: JSON.stringify(Object.assign({ acao: acao }, dados || {})), signal: ctrl.signal })
    .then(function (r) {
      if (!r.ok) throw new Error('o servidor respondeu ' + r.status);
      return r.json();
    })
    .then(function (j) {
      clearTimeout(limite);
      // nomes das etapas na tela, mesmo que o servidor ainda mande o anterior
      if (j.etapas && j.etapas.formalizacao) j.etapas.formalizacao.nome = 'Registro de Formalização para Início de TCC';
      if (j.etapas && j.etapas.defesa) j.etapas.defesa.nome = 'Inscrição para Defesa';
      return j;
    }, function (e) {
      clearTimeout(limite);
      if (tentativa < 2 && SEM_REPETIR.indexOf(acao) < 0)
        return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return api(acao, dados, tentativa + 1); });
      if (e.name === 'AbortError') throw new Error('O servidor do Google demorou demais. Tente de novo.');
      throw new Error('Não consegui falar com o servidor. Verifique a internet e tente de novo.');
    });
}

/** Cria um elemento: h('div', {class:'x', text:'oi', onclick: f}, [filhos]) */
function h(tag, attrs, filhos) {
  var el = document.createElement(tag);
  Object.keys(attrs || {}).forEach(function (k) {
    var v = attrs[k];
    if (v === null || v === undefined || v === false) return;
    if (k.slice(0, 2) === 'on') el[k] = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  });
  [].concat(filhos || []).forEach(function (f) { if (f) el.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
  return el;
}

function mostrar(el, filhos) { el.textContent = ''; [].concat(filhos).forEach(function (f) { if (f) el.appendChild(f); }); }
