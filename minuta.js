// Minuta do resultado em Word (.docx), para copiar e colar no SEI (que já põe o brasão e o rodapé).
// O .docx é um zip de XML: o CFB que vem no SheetJS monta o zip.
var DIRECAO = {
  nome: 'MILENE LOPES DOS SANTOS QUETA', cargo: 'Diretora-geral',
  portaria: 'reconduzida pela Portaria nº 698/2026, de 13 de maio de 2026, publicada no Diário Oficial da União de 14 de maio de 2026, seção 2'
};
var ASSUNTO = {
  formalizacao: { frase: 'dos registros de formalização para início do TCC', titulo: 'DOS REGISTROS DE FORMALIZAÇÃO' },
  defesa: { frase: 'das inscrições para defesa de TCC', titulo: 'DAS INSCRIÇÕES PARA DEFESA' }
};

/** "EDITAL Nº 48/..., DE 11 DE DEZEMBRO DE 2026" vira "Edital Nº 48/..., de 11 de dezembro de 2026". */
function citacaoEdital(edital) {
  var m = /^\s*EDITAL\s+(.+?),?\s+(DE\s+\d.*?)\s*$/i.exec(edital || '');
  return m ? 'Edital ' + m[1] + ', ' + m[2].toLowerCase() : 'Edital';
}

/**
 * r = { edital, semestre, etapa: 'formalizacao'|'defesa', final, cursos: [{ nome, alunos: [{ nome, situacao }] }] }
 * Só entram deferidos e indeferidos, em ordem alfabética, uma tabela por curso. Devolve Uint8Array.
 */
function minutaDocx(r) {
  function x(s) { return String(s).replace(/[\u0000-\u0008\u000B-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function texto(t, negrito) {
    return '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (negrito ? '<w:b/>' : '') +
      '<w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
  }
  function par(trechos, o) {
    o = o || {};
    return '<w:p><w:pPr>' + (o.fundo ? '<w:shd w:val="clear" w:color="auto" w:fill="E6E6E6"/>' : '') +
      '<w:spacing w:before="' + (o.antes || 0) + '" w:after="' + (o.depois === undefined ? 120 : o.depois) + '"/>' +
      '<w:jc w:val="' + (o.alinhar || 'both') + '"/></w:pPr>' + trechos.join('') + '</w:p>';
  }
  var LARGURAS = [900, 6700, 2000];
  function linha(celulas, cabecalho) {
    return '<w:tr>' + (cabecalho ? '<w:trPr><w:tblHeader/></w:trPr>' : '') + celulas.map(function (c, i) {
      return '<w:tc><w:tcPr><w:tcW w:w="' + LARGURAS[i] + '" w:type="dxa"/>' + (cabecalho ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>' : '') +
        '<w:vAlign w:val="center"/></w:tcPr>' + par([texto(c, cabecalho)], { depois: 0, alinhar: i === 1 ? 'left' : 'center' }) + '</w:tc>';
    }).join('') + '</w:tr>';
  }
  function tabela(alunos) {
    var borda = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (l) { return '<w:' + l + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join('');
    return '<w:tbl><w:tblPr><w:tblW w:w="9600" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + borda + '</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      LARGURAS.map(function (l) { return '<w:gridCol w:w="' + l + '"/>'; }).join('') + '</w:tblGrid>' + linha(['Nº', 'Estudante', 'Resultado'], true) +
      alunos.map(function (a, i) { return linha([i + 1, a.nome, a.situacao === 'Deferida' ? 'Deferido' : 'Indeferido']); }).join('') + '</w:tbl>';
  }

  var a = ASSUNTO[r.etapa], fase = r.final ? 'final' : 'preliminar';
  var corpo = par([texto(r.edital, true)], { alinhar: 'center', depois: 240 }) +
    par([texto('REGULAMENTO PARA A FORMALIZAÇÃO E PARA AS INSCRIÇÕES DE DEFESA DE TRABALHO DE CONCLUSÃO DOS CURSOS DE GRADUAÇÃO DO CAMPUS GURUPI DO IFTO PARA O SEMESTRE ' + r.semestre)], { alinhar: 'center', depois: 360 }) +
    par([texto('A DIRETORA-GERAL DO CAMPUS GURUPI, DO INSTITUTO FEDERAL DE EDUCAÇÃO, CIÊNCIA E TECNOLOGIA DO TOCANTINS', true),
      texto(', ' + DIRECAO.portaria + ', no uso de suas atribuições legais e regimentais, torna público o resultado ' + fase + ' ' + a.frase +
        ' do ' + citacaoEdital(r.edital) + ', dos Cursos de Graduação do Campus Gurupi, para o semestre ' + r.semestre + ', conforme segue:')], { depois: 240 }) +
    par([texto('1. DO RESULTADO ' + fase.toUpperCase() + ' ' + a.titulo, true)], { fundo: true, alinhar: 'left' });

  var n = 0;
  r.cursos.forEach(function (c) {
    var alunos = c.alunos.filter(function (i) { return i.situacao === 'Deferida' || i.situacao === 'Indeferida'; })
      .sort(function (p, q) { return p.nome.localeCompare(q.nome, 'pt-BR'); });
    if (!alunos.length) return;
    corpo += par([texto('1.' + (++n) + '. ' + c.nome + ':', true)], { antes: 240, alinhar: 'left' }) + tabela(alunos);
  });
  corpo += par([texto(DIRECAO.nome)], { antes: 720, depois: 0, alinhar: 'center' }) + par([texto(DIRECAO.cargo)], { depois: 0, alinhar: 'center' });

  var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  var partes = {
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + corpo +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>'
  };
  var zip = XLSX.CFB.utils.cfb_new();
  Object.keys(partes).forEach(function (nome) { XLSX.CFB.utils.cfb_add(zip, nome, new TextEncoder().encode(XML + partes[nome])); });
  return new Uint8Array(XLSX.CFB.write(zip, { fileType: 'zip', type: 'array' }));
}
