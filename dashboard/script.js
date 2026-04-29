
let dadosOriginais = [];
let dadosFiltrados = [];

const demoCSV = `tempo_ms,sala,temperatura,umidade,pressao,luminosidade,ruido,indice,classificacao,recomendacao
0,Sala 1,24.5,58.2,1012.4,460,35,100,Adequado,Ambiente adequado para permanencia.
300000,Sala 1,25.1,60.1,1012.0,430,43,100,Adequado,Ambiente adequado para permanencia.
600000,Sala 1,27.3,62.5,1011.8,390,52,92,Adequado,Ambiente adequado para permanencia.
900000,Sala 1,29.2,65.0,1011.5,280,64,55,Inadequado,Verificar ventilacao e reduzir acumulacao de calor.
1200000,Sala 1,30.1,68.1,1011.2,260,70,45,Inadequado,Verificar ventilacao e reduzir acumulacao de calor.
1500000,Sala 1,28.4,61.4,1012.1,340,58,77,Atencao,Verificar ventilacao e reduzir acumulacao de calor.
1800000,Sala 2,23.8,55.0,1012.8,510,31,100,Adequado,Ambiente adequado para permanencia.
2100000,Sala 2,24.4,56.5,1012.6,495,38,100,Adequado,Ambiente adequado para permanencia.
2400000,Sala 2,26.0,59.1,1012.2,410,49,100,Adequado,Ambiente adequado para permanencia.
2700000,Sala 2,27.8,63.5,1011.9,310,56,77,Atencao,Ambiente em atencao; acompanhar novas medicoes.
3000000,Sala 2,29.5,69.2,1011.3,240,61,55,Inadequado,Verificar ventilacao e reduzir acumulacao de calor.
3300000,Sala 2,28.7,71.0,1011.1,290,59,60,Atencao,Verificar ventilacao e reduzir acumulacao de calor.
3600000,Laboratorio,25.0,57.0,1012.7,650,44,100,Adequado,Ambiente adequado para permanencia.
3900000,Laboratorio,25.7,58.2,1012.5,630,48,100,Adequado,Ambiente adequado para permanencia.
4200000,Laboratorio,26.5,61.8,1012.0,590,53,92,Adequado,Ambiente adequado para permanencia.
4500000,Laboratorio,27.1,64.0,1011.9,560,57,92,Adequado,Ambiente adequado para permanencia.
4800000,Laboratorio,28.9,66.5,1011.4,520,62,70,Atencao,Verificar ventilacao e reduzir acumulacao de calor.
5100000,Laboratorio,29.3,68.8,1011.0,500,67,70,Atencao,Verificar ventilacao e reduzir acumulacao de calor.`;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btnDemo").addEventListener("click", () => carregarCSV(demoCSV, "Dados demonstrativos"));

  document.getElementById("csvFile").addEventListener("change", evento => {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = e => carregarCSV(e.target.result, `Arquivo: ${arquivo.name}`);
    leitor.readAsText(arquivo, "UTF-8");
  });

  document.getElementById("filtroSala").addEventListener("change", atualizarDashboard);
  document.getElementById("filtroClassificacao").addEventListener("change", atualizarDashboard);

  carregarCSV(demoCSV, "Dados demonstrativos");
});

function carregarCSV(texto, fonte) {
  dadosOriginais = parseCSV(texto).map(normalizarLinha).filter(Boolean);
  document.getElementById("statusFonte").textContent = fonte;
  preencherFiltroSala();
  atualizarDashboard();
}

function parseCSV(texto) {
  const linhas = texto.trim().split(/\r?\n/).filter(Boolean);
  if (linhas.length < 2) return [];
  const cabecalho = linhas[0].split(",").map(c => c.trim());
  return linhas.slice(1).map(linha => {
    const valores = separarCSV(linha);
    const obj = {};
    cabecalho.forEach((campo, i) => obj[campo] = valores[i] !== undefined ? valores[i].trim() : "");
    return obj;
  });
}

function separarCSV(linha) {
  const valores = [];
  let atual = "";
  let dentroAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const char = linha[i];
    if (char === '"') { dentroAspas = !dentroAspas; continue; }
    if (char === "," && !dentroAspas) { valores.push(atual); atual = ""; continue; }
    atual += char;
  }
  valores.push(atual);
  return valores;
}

function normalizarLinha(linha) {
  const temperatura = Number(linha.temperatura);
  const umidade = Number(linha.umidade);
  const pressao = Number(linha.pressao);
  const luminosidade = Number(linha.luminosidade);
  const ruido = Number(linha.ruido);
  const indice = Number(linha.indice);
  const tempoMs = Number(linha.tempo_ms);
  if ([temperatura, umidade, pressao, luminosidade, ruido, indice, tempoMs].some(Number.isNaN)) return null;
  return {
    tempo_ms: tempoMs,
    sala: linha.sala || "Sala 1",
    temperatura, umidade, pressao, luminosidade, ruido, indice,
    classificacao: linha.classificacao || classificarIndice(indice),
    recomendacao: linha.recomendacao || "Sem recomendacao registrada."
  };
}

function preencherFiltroSala() {
  const select = document.getElementById("filtroSala");
  const salas = [...new Set(dadosOriginais.map(d => d.sala))].sort();
  select.innerHTML = `<option value="todas">Todas</option>`;
  salas.forEach(sala => {
    const option = document.createElement("option");
    option.value = sala;
    option.textContent = sala;
    select.appendChild(option);
  });
}

function atualizarDashboard() {
  const sala = document.getElementById("filtroSala").value;
  const classificacao = document.getElementById("filtroClassificacao").value;
  dadosFiltrados = dadosOriginais.filter(dado => {
    const passaSala = sala === "todas" || dado.sala === sala;
    const passaClassificacao = classificacao === "todas" || dado.classificacao === classificacao;
    return passaSala && passaClassificacao;
  });

  atualizarCards();
  atualizarTabela();
  atualizarRecomendacoes();
  desenharGraficoLinha("graficoIndice", [{ nome: "Indice", campo: "indice" }], 0, 100);
  desenharGraficoLinha("graficoTermico", [{ nome: "Temperatura", campo: "temperatura" }, { nome: "Umidade", campo: "umidade" }]);
  desenharGraficoLinha("graficoAmbiente", [{ nome: "Luminosidade", campo: "luminosidade" }, { nome: "Ruido", campo: "ruido" }]);
  desenharGraficoBarrasClassificacao();
}

function media(campo) {
  if (!dadosFiltrados.length) return 0;
  return dadosFiltrados.reduce((acc, item) => acc + item[campo], 0) / dadosFiltrados.length;
}

function atualizarCards() {
  setTexto("mediaTemperatura", media("temperatura").toFixed(1));
  setTexto("mediaUmidade", media("umidade").toFixed(1));
  setTexto("mediaLuminosidade", media("luminosidade").toFixed(0));
  setTexto("mediaRuido", media("ruido").toFixed(0));
  setTexto("mediaIndice", media("indice").toFixed(0));
  setTexto("totalRegistros", dadosFiltrados.length);
}

function setTexto(id, valor) { document.getElementById(id).textContent = valor; }

function atualizarTabela() {
  const tbody = document.getElementById("tabelaDados");
  tbody.innerHTML = "";
  const ultimos = [...dadosFiltrados].slice(-60).reverse();
  ultimos.forEach(d => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatarTempo(d.tempo_ms)}</td>
      <td>${d.sala}</td>
      <td>${d.temperatura.toFixed(1)} °C</td>
      <td>${d.umidade.toFixed(1)}%</td>
      <td>${d.pressao.toFixed(1)} hPa</td>
      <td>${d.luminosidade.toFixed(0)} lux</td>
      <td>${d.ruido}/100</td>
      <td><strong>${d.indice}</strong></td>
      <td><span class="badge ${d.classificacao}">${labelClassificacao(d.classificacao)}</span></td>
      <td>${d.recomendacao}</td>`;
    tbody.appendChild(tr);
  });
}

function atualizarRecomendacoes() {
  const container = document.getElementById("recomendacoes");
  container.innerHTML = "";
  if (!dadosFiltrados.length) {
    container.innerHTML = `<div class="recommendation-item">Nenhum dado disponível com os filtros selecionados.</div>`;
    return;
  }
  const contagem = {};
  dadosFiltrados.forEach(d => contagem[d.recomendacao] = (contagem[d.recomendacao] || 0) + 1);
  Object.entries(contagem).sort((a,b)=>b[1]-a[1]).slice(0,5).forEach(([texto,qtd]) => {
    const div = document.createElement("div");
    div.className = "recommendation-item";
    div.innerHTML = `<strong>${qtd} ocorrência(s)</strong>${texto}`;
    container.appendChild(div);
  });
}

function desenharGraficoLinha(canvasId, series, minFixo = null, maxFixo = null) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext("2d");
  limparCanvas(ctx, canvas);
  if (!dadosFiltrados.length) { desenharMensagem(ctx, canvas, "Sem dados para exibir"); return; }

  const padding = 46;
  const largura = canvas.width - padding * 2;
  const altura = canvas.height - padding * 2;
  const todosValores = [];
  series.forEach(serie => dadosFiltrados.forEach(d => todosValores.push(d[serie.campo])));
  let min = minFixo !== null ? minFixo : Math.min(...todosValores);
  let max = maxFixo !== null ? maxFixo : Math.max(...todosValores);
  if (min === max) { min -= 1; max += 1; }

  desenharEixos(ctx, canvas, padding, min, max);
  series.forEach((serie, index) => {
    ctx.beginPath();
    ctx.lineWidth = 3;
    ctx.setLineDash(index === 1 ? [8, 6] : []);
    dadosFiltrados.forEach((d, i) => {
      const x = padding + (i / Math.max(dadosFiltrados.length - 1, 1)) * largura;
      const y = padding + altura - ((d[serie.campo] - min) / (max - min)) * altura;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = index === 0 ? "#2563eb" : "#0f766e";
    ctx.stroke();
    ctx.setLineDash([]);
    desenharLegenda(ctx, serie.nome, padding + index * 160, 22, ctx.strokeStyle);
  });
}

function desenharGraficoBarrasClassificacao() {
  const canvas = document.getElementById("graficoClassificacao");
  const ctx = canvas.getContext("2d");
  limparCanvas(ctx, canvas);
  if (!dadosFiltrados.length) { desenharMensagem(ctx, canvas, "Sem dados para exibir"); return; }

  const contagem = { Adequado: 0, Atencao: 0, Inadequado: 0 };
  dadosFiltrados.forEach(d => { if (contagem[d.classificacao] !== undefined) contagem[d.classificacao]++; });
  const labels = Object.keys(contagem);
  const valores = Object.values(contagem);
  const max = Math.max(...valores, 1);
  const padding = 52;
  const larguraBarra = 120;
  const espaco = 90;
  const baseY = canvas.height - padding;
  const alturaMax = canvas.height - padding * 2;

  ctx.strokeStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, baseY);
  ctx.lineTo(canvas.width - padding, baseY);
  ctx.stroke();

  labels.forEach((label, i) => {
    const valor = contagem[label];
    const altura = (valor / max) * alturaMax;
    const x = padding + 70 + i * (larguraBarra + espaco);
    const y = baseY - altura;
    ctx.fillStyle = label === "Adequado" ? "#15803d" : label === "Atencao" ? "#b45309" : "#b91c1c";
    ctx.fillRect(x, y, larguraBarra, altura);
    ctx.fillStyle = "#152033";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "center";
    ctx.fillText(valor, x + larguraBarra / 2, y - 10);
    ctx.font = "14px Arial";
    ctx.fillText(labelClassificacao(label), x + larguraBarra / 2, baseY + 26);
  });
}

function limparCanvas(ctx, canvas) { ctx.clearRect(0, 0, canvas.width, canvas.height); }

function desenharEixos(ctx, canvas, padding, min, max) {
  const altura = canvas.height - padding * 2;
  const largura = canvas.width - padding * 2;
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, padding + altura);
  ctx.lineTo(padding + largura, padding + altura);
  ctx.stroke();
  ctx.fillStyle = "#667085";
  ctx.font = "12px Arial";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const valor = min + ((max - min) / 4) * i;
    const y = padding + altura - (i / 4) * altura;
    ctx.fillText(valor.toFixed(0), padding - 8, y + 4);
    ctx.strokeStyle = "#eef2f7";
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(padding + largura, y);
    ctx.stroke();
  }
}

function desenharLegenda(ctx, texto, x, y, cor) {
  ctx.fillStyle = cor;
  ctx.fillRect(x, y - 10, 26, 5);
  ctx.fillStyle = "#152033";
  ctx.font = "14px Arial";
  ctx.textAlign = "left";
  ctx.fillText(texto, x + 34, y);
}

function desenharMensagem(ctx, canvas, texto) {
  ctx.fillStyle = "#667085";
  ctx.font = "18px Arial";
  ctx.textAlign = "center";
  ctx.fillText(texto, canvas.width / 2, canvas.height / 2);
}

function classificarIndice(indice) {
  if (indice >= 80) return "Adequado";
  if (indice >= 60) return "Atencao";
  return "Inadequado";
}

function labelClassificacao(valor) {
  if (valor === "Atencao") return "Atenção";
  return valor;
}

function formatarTempo(ms) {
  const minutos = Math.floor(ms / 60000);
  const horas = Math.floor(minutos / 60);
  const minRestante = minutos % 60;
  if (horas > 0) return `${horas}h ${String(minRestante).padStart(2, "0")}min`;
  return `${minutos}min`;
}
