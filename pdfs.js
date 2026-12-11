// Gera os anexos preenchidos (jsPDF) e junta tudo em um PDF só (pdf-lib).

/** Cabeçalho do IFTO; devolve a altura onde o texto começa. */
function cabecalhoPdf(doc, brasao, linhas) {
  var L = doc.internal.pageSize.getWidth(), y = 12;
  if (brasao) { doc.addImage(brasao, 'JPEG', L / 2 - 8, y, 16, 17); y += 21; }
  doc.setFont('times', 'normal').setFontSize(10);
  ['Ministério da Educação', 'Instituto Federal de Educação, Ciência e Tecnologia do Tocantins', 'Campus Gurupi']
    .forEach(function (t) { doc.text(t, L / 2, y, { align: 'center' }); y += 4.5; });
  y += 4;
  doc.setFont('times', 'bold').setFontSize(12);
  linhas.forEach(function (t) { doc.splitTextToSize(t, 170).forEach(function (s) { doc.text(s, L / 2, y, { align: 'center' }); y += 5.5; }); });
  return y + 4;
}

function carregarBrasao() {
  return fetch('brasao.jpg').then(function (r) { return r.blob(); }).then(function (b) {
    return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(b); });
  }).catch(function () { return null; });
}

/** Anexos pedidos (números de 1 a 5) já preenchidos, prontos para assinar. */
function gerarAnexos(d, curso, semestre, brasao, quais) {
  var doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), y, M = 20, W = 170, paginas = 0;
  var quer = function (n) { return quais.indexOf(n) >= 0; };

  function nova(titulo, num) {
    if (paginas++) doc.addPage();
    y = cabecalhoPdf(doc, brasao, ['ANEXO ' + ['I', 'II', 'III', 'IV', 'V'][num - 1], titulo]);
    doc.setFont('times', 'normal').setFontSize(11);
  }
  function p(texto, opc) {
    opc = opc || {};
    doc.setFont('times', opc.negrito ? 'bold' : 'normal');
    var linhas = doc.splitTextToSize(texto, W);
    doc.text(linhas, M, y, { lineHeightFactor: 1.35 });
    y += linhas.length * 5.2 + (opc.depois === undefined ? 2 : opc.depois);
  }
  function assinatura(nome, papel) {
    y += 14;
    doc.line(55, y, 155, y);
    doc.setFont('times', 'normal').text([nome, papel], 105, y + 4.5, { align: 'center' });
    y += 16;
  }
  function data() { y += 3; p('Gurupi, ____ de ________________ de ________.'); }
  function pessoa(papel, nome, tit, email, tel) {
    p(papel, { negrito: true, depois: 0 });
    p('Nome: ' + nome + (tit ? '     Titulação: ' + tit : ''), { depois: 0 });
    p('E-mail: ' + (email || '____________________') + '     Telefone: ' + (tel || '_______________'));
  }
  var prof = d.orientador;

  if (quer(1)) {
  nova('REGISTRO DE FORMALIZAÇÃO PARA INÍCIO DE TRABALHO DE CONCLUSÃO DE CURSO', 1);
  p('Curso: ' + curso + '     Semestre: ' + semestre);
  p('Estudante: ' + d.nome);
  p('Matrícula: ' + d.matricula);
  p('Título provisório: ' + d.titulo);
  p('Professor(a) Orientador(a): ' + prof);
  p('Professor(a) Coorientador(a) (se houver): ' + (d.coorientador || '—'));
  p('Consideração e aceite do(a) Professor(a) Orientador(a):', { depois: 0 });
  p('_______________________________________________________________________________', { depois: 0 });
  p('_______________________________________________________________________________');
  p('Cronograma de encontros para orientação (Art. 9º, § 1º):', { depois: 0 });
  p(d.cronograma || '_______________________________________________________________________________');
  data();
  assinatura(d.nome, 'Estudante');
  assinatura(prof, 'Professor(a) Orientador(a)');
  assinatura('', 'Professor(a) Supervisor(a) de TCC');

  }

  if (quer(2)) {
  nova('REQUERIMENTO DE BANCA AVALIADORA DE TRABALHO DE CONCLUSÃO DE CURSO', 2);
  p('Senhor(a) Professor(a) Supervisor(a) do Trabalho de Conclusão de Curso, eu, Prof.(a) ' + prof +
    ', venho requerer composição de Banca Avaliadora para o Trabalho de Conclusão de Curso intitulado "' + d.titulo +
    '", de autoria de ' + d.nome + ', e-mail ' + d.email + ', telefone ' + d.telefone + '.');
  p('Composição da Banca Examinadora', { negrito: true });
  pessoa('Presidente (orientador)', prof, d.orientadorTit, d.orientadorEmail, d.orientadorTel);
  pessoa('Avaliador 1', d.avaliador1Nome, d.avaliador1Tit, d.avaliador1Email, d.avaliador1Tel);
  pessoa('Avaliador 2', d.avaliador2Nome, d.avaliador2Tit, d.avaliador2Email, d.avaliador2Tel);
  pessoa('Suplente', d.suplenteNome, d.suplenteTit, d.suplenteEmail, d.suplenteTel);
  if (d.coorientador) p('Coorientador(a): ' + d.coorientador);
  data();
  assinatura(d.nome, 'Estudante');
  assinatura(prof, 'Professor(a) Orientador(a)');
  p('A ser preenchido pelo(a) Professor(a) Supervisor(a) do TCC. O trabalho será apresentado na data ____/____/______, horário ________, local ______________________.');

  }

  if (quer(3)) {
  nova('DECLARAÇÃO DE AUTORIA DE TRABALHO (Lei nº 9.610, de 19/02/1998)', 3);
  p('Estudante: ' + d.nome);
  p('Orientador(a): ' + prof);
  p('Coorientador(a) (se houver): ' + (d.coorientador || '—'));
  p('Título do Trabalho: ' + d.titulo);
  p('Declaro para os devidos fins que o Trabalho de Conclusão de Curso – TCC atende às normas técnicas e científicas exigidas na elaboração de textos previstas no Regulamento de Trabalho de Conclusão de Curso (TCC) dos Cursos de Graduação Presenciais do IFTO. As citações e paráfrases estão indicadas e apresentam a origem da ideia do autor com as respectivas obras e anos de publicação. Caso não apresentem estas indicações, ou seja, caracterize crime de plágio, estou ciente das implicações legais decorrentes desse ato.');
  p('O Código Penal em vigor, no capítulo que trata dos crimes contra a propriedade intelectual, dispõe sobre o crime de violação de direito autoral: Art. 184. Violar direitos de autor e os que lhe são conexos: Pena – detenção, de 3 (três) meses a 1 (um) ano, ou multa. § 1º Se a violação consistir em reprodução total ou parcial, com intuito de lucro direto ou indireto, por qualquer meio ou processo, de obra intelectual, interpretação, execução ou fonograma, sem autorização expressa do autor, do artista intérprete ou executante, do produtor, conforme o caso, ou de quem o represente: Pena – reclusão de 2 (dois) a 4 (quatro) anos, e multa. § 2º Na mesma pena do § 1º incorre quem, com intuito de lucro direto ou indireto, distribui, vende, expõe à venda, aluga, introduz no País, adquire, oculta, tem em depósito, original ou cópia de obra intelectual ou fonograma reproduzido com violação do direito de autor, do direito de artista intérprete ou executante ou do direito do produtor de fonograma, ou, ainda, aluga original ou cópia de obra intelectual ou fonograma, sem a expressa autorização dos titulares dos direitos ou de quem os represente.');
  p('Declaro, ainda, ser de minha autoria e de minha inteira responsabilidade o texto apresentado no Trabalho de Conclusão de Curso.');
  data();
  assinatura(d.nome, 'Estudante');

  }

  if (quer(4)) {
  nova('RELATÓRIO DE FREQUÊNCIA', 4);
  p('Estudante: ' + d.nome, { depois: 0 });
  p('Orientador(a)/Coorientador(a): ' + prof + (d.coorientador ? ' / ' + d.coorientador : ''));
  var cols = [10, 24, 22, 54, 24, 36], tit = ['Qt.', 'Data', 'Horário', 'Atividades desenvolvidas', 'Local', 'Assinaturas'];
  var x = M, alt = 8.4;
  doc.setFontSize(9);
  cols.forEach(function (c, i) { doc.rect(x, y, c, 7); doc.text(tit[i], x + 1.5, y + 4.7); x += c; });
  y += 7;
  for (var n = 1; n <= 18; n++) {
    x = M;
    cols.forEach(function (c, i) {
      doc.rect(x, y, c, alt);
      if (i === 0) doc.text(String(n), x + 2, y + 5.5);
      if (i === 5) { doc.text('Est.:', x + 1, y + 3.4); doc.text('Orient.:', x + 1, y + 7.2); }
      x += c;
    });
    y += alt;
  }
  doc.setFontSize(11);
  y += 3;
  data();
  y -= 6;
  assinatura(d.nome, 'Estudante');
  y -= 5;
  assinatura(prof, 'Orientador(a)');

  }

  if (quer(5) && d.coorientador) {
    nova('CONVITE AO COORIENTADOR', 5);
    p('Para Prof.(a) ' + d.coorientador);
    p('Senhor(a) Professor(a),');
    p('O(A) estudante ' + d.nome + ', regularmente matriculado(a) sob o nº ' + d.matricula + ' no curso ' + curso +
      ' do Instituto Federal de Educação, Ciência e Tecnologia do Tocantins – Campus Gurupi, convida Vossa Senhoria para realizar as orientações necessárias como coorientador(a), com ciência e anuência do(a) Professor(a) Orientador(a) ' +
      prof + ', no Projeto de TCC "' + d.titulo + '".');
    data();
    assinatura(d.nome, 'Estudante');
    assinatura(prof, 'Professor(a) Orientador(a)');
    assinatura(d.coorientador, 'Coorientador(a)');
  }
  return doc;
}

/** Capa com os dados + todos os anexos num PDF só. Devolve Uint8Array. */
async function juntarPdfs(d, curso, semestre, arquivos, brasao, titulo) {
  var capa = new jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  var y = cabecalhoPdf(capa, brasao, [titulo.toUpperCase() + ' – ' + semestre, curso]);
  capa.setFont('times', 'normal').setFontSize(12);
  [['Estudante', d.nome], ['Matrícula', d.matricula], ['E-mail', d.email], ['Telefone', d.telefone], ['Título', d.titulo],
    ['Orientador(a)', d.orientador], ['Coorientador(a)', d.coorientador || '—'], ['Avaliador 1', d.avaliador1],
    ['Avaliador 2', d.avaliador2], ['Suplente', d.suplente], ['Cronograma', d.cronograma], ['Documentos', arquivos.map(function (a) { return a.rotulo; }).join('; ')],
    ['Enviada em', new Date().toLocaleString('pt-BR')]].filter(function (par) { return par[1]; }).forEach(function (par) {
      var l = capa.splitTextToSize(par[0] + ': ' + (par[1] || ''), 170);
      capa.text(l, 20, y);
      y += l.length * 5.5 + 2;
    });
  var saida = await PDFLib.PDFDocument.load(capa.output('arraybuffer'));
  for (var i = 0; i < arquivos.length; i++) await anexarArquivo(saida, arquivos[i].bytes);
  return saida.save();
}

/** Acrescenta um PDF, JPG ou PNG ao documento. PDF protegido gera erro. */
async function anexarArquivo(saida, bytes) {
  if (bytes[0] === 0x25 && bytes[1] === 0x50) {
    var org = await PDFLib.PDFDocument.load(bytes);
    (await saida.copyPages(org, org.getPageIndices())).forEach(function (pg) { saida.addPage(pg); });
  } else {
    var img = bytes[0] === 0xFF ? await saida.embedJpg(bytes) : await saida.embedPng(bytes);
    var esc = Math.min(555 / img.width, 802 / img.height, 1), w = img.width * esc, alt = img.height * esc;
    saida.addPage([595, 842]).drawImage(img, { x: (595 - w) / 2, y: (842 - alt) / 2, width: w, height: alt });
  }
}