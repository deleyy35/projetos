const MOEDAS = {
  BRL: { bandeira: '🇧🇷', locale: 'pt-BR', taxaFallback: 1 },
  USD: { bandeira: '🇺🇸', locale: 'en-US', taxaFallback: 0.175 },
  EUR: { bandeira: '🇪🇺', locale: 'de-DE', taxaFallback: 0.162 },
  GBP: { bandeira: '🇬🇧', locale: 'en-GB', taxaFallback: 0.138 }
};

const API_URL = 'https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL,GBP-BRL';
const CACHE_KEY = 'techstore_cambio_cache_v2';
const CACHE_TTL_MS = 5 * 60 * 1000;
const TAXA_IOF = 0.0438;
const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;

// Detecta moeda inicial com base no idioma do navegador do visitante
function detectarMoedaInicial() {
  const lang = navigator.language || 'pt-BR';
  if (lang.startsWith('en-GB')) return 'GBP';
  if (lang.startsWith('en')) return 'USD';
  if (lang.startsWith('de') || lang.startsWith('fr') || lang.startsWith('es-ES')) return 'EUR';
  return 'BRL';
}

const estado = {
  taxas: { BRL: 1 },
  moedaBase: detectarMoedaInicial(),
  incluirIOF: false,
  origemDados: 'Carregando...',
  componenteAtivo: null
};

const formatadores = Object.fromEntries(
  Object.entries(MOEDAS).map(([codigo, cfg]) => [
    codigo,
    new Intl.NumberFormat(cfg.locale, { style: 'currency', currency: codigo })
  ])
);

function calcularValor(valorBRL, codigoDestino) {
  const taxa = estado.taxas[codigoDestino] ?? MOEDAS[codigoDestino].taxaFallback;
  let convertido = valorBRL * taxa;
  if (estado.incluirIOF && codigoDestino !== 'BRL') {
    convertido *= (1 + TAXA_IOF);
  }
  return convertido;
}

// ========================================================
// WEB COMPONENT NATIVO: <preco-global valor="649.90">
// ========================================================
class PrecoGlobal extends HTMLElement {
  connectedCallback() {
    this.valorBRL = parseFloat(this.getAttribute('valor')) || 0;
    this.innerHTML = `
      <button type="button" class="preco-container" aria-describedby="tooltip">
        <span class="valor-principal"></span>
        <span class="badge-fx"></span>
      </button>
    `;
    this.atualizar();
  }

  atualizar() {
    const valorConvertido = calcularValor(this.valorBRL, estado.moedaBase);
    this.querySelector('.valor-principal').textContent = formatadores[estado.moedaBase].format(valorConvertido);

    const outrasMoedas = Object.keys(MOEDAS).filter((m) => m !== estado.moedaBase).join(' · ');
    this.querySelector('.badge-fx').textContent = outrasMoedas;
  }
}

customElements.define('preco-global', PrecoGlobal);

// ========================================================
// CONTROLADOR DA INTERFACE E CÂMBIO
// ========================================================
const tooltip = document.getElementById('tooltip');
const backdropMobile = document.getElementById('backdrop-mobile');
const statusBadge = document.getElementById('status-api');
const statusTexto = document.getElementById('status-texto');
const seletorMoeda = document.getElementById('seletor-moeda-base');
const checkIOF = document.getElementById('check-iof');
const toast = document.getElementById('toast');

seletorMoeda.value = estado.moedaBase;

async function inicializarTaxas() {
  const cacheSalvo = localStorage.getItem(CACHE_KEY);

  if (cacheSalvo) {
    const { timestamp, taxas, hora } = JSON.parse(cacheSalvo);
    if (Date.now() - timestamp < CACHE_TTL_MS) {
      estado.taxas = taxas;
      estado.origemDados = 'Cache local (ao vivo)';
      atualizarStatusUI(true, `Câmbio atualizado às ${hora}`);
      atualizarTodosComponentes();
      return;
    }
  }

  try {
    const resposta = await fetch(API_URL);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();

    estado.taxas = {
      BRL: 1,
      USD: 1 / parseFloat(dados.USDBRL.bid),
      EUR: 1 / parseFloat(dados.EURBRL.bid),
      GBP: 1 / parseFloat(dados.GBPBRL.bid)
    };

    const horaAtual = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    estado.origemDados = 'Cotação comercial ao vivo';

    localStorage.setItem(CACHE_KEY, JSON.stringify({
      timestamp: Date.now(),
      taxas: estado.taxas,
      hora: horaAtual
    }));

    atualizarStatusUI(true, `Câmbio ao vivo · ${horaAtual}`);
  } catch {
    estado.taxas = Object.fromEntries(
      Object.entries(MOEDAS).map(([cod, cfg]) => [cod, cfg.taxaFallback])
    );
    estado.origemDados = 'Taxas estimadas (offline)';
    atualizarStatusUI(false, 'Modo offline · Taxas estimadas');
  }

  atualizarTodosComponentes();
}

function atualizarStatusUI(online, texto) {
  statusBadge.className = `badge-status ${online ? 'online' : 'offline'}`;
  statusTexto.textContent = texto;
}

function atualizarTodosComponentes() {
  document.querySelectorAll('preco-global').forEach((el) => el.atualizar());
}

function abrirTooltip(componente, x = 0, y = 0) {
  estado.componenteAtivo = componente;
  const valorBRL = componente.valorBRL;
  const moedasSecundarias = Object.keys(MOEDAS).filter((m) => m !== estado.moedaBase);

  const linhasHTML = moedasSecundarias.map((codigo) => {
    const valor = calcularValor(valorBRL, codigo);
    return `
      <div class="linha-moeda">
        <span class="moeda-info">
          <span>${MOEDAS[codigo].bandeira}</span>
          <span>${codigo}</span>
        </span>
        <span class="valor-convertido">${formatadores[codigo].format(valor)}</span>
      </div>
    `;
  }).join('');

  tooltip.innerHTML = `
    <div class="tooltip-header">
      <span>Equivalente em</span>
      <span>${estado.incluirIOF ? 'C/ IOF 4,38%' : 'S/ Impostos'}</span>
    </div>
    ${linhasHTML}
    <div class="tooltip-footer">
      <span>${estado.origemDados}</span>
      <span>${IS_TOUCH ? 'Toque fora p/ fechar' : 'Clique p/ copiar'}</span>
    </div>
  `;

  tooltip.classList.add('visivel');
  tooltip.setAttribute('aria-hidden', 'false');

  if (IS_TOUCH) {
    backdropMobile.classList.add('visivel');
  } else {
    posicionarTooltipDesktop(x, y);
  }
}

function fecharTooltip() {
  estado.componenteAtivo = null;
  tooltip.classList.remove('visivel');
  tooltip.setAttribute('aria-hidden', 'true');
  backdropMobile.classList.remove('visivel');
}

function posicionarTooltipDesktop(x, y) {
  if (IS_TOUCH) return;
  const margem = 16;
  const posX = (x + tooltip.offsetWidth + margem > window.innerWidth) ? x - tooltip.offsetWidth - margem : x + margem;
  const posY = (y + tooltip.offsetHeight + margem > window.innerHeight) ? y - tooltip.offsetHeight - margem : y + margem;
  tooltip.style.transform = `translate3d(${Math.max(margem, posX)}px, ${Math.max(margem, posY)}px, 0)`;
}

function exibirToast(mensagem) {
  toast.textContent = mensagem;
  toast.classList.add('visivel');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toast.classList.remove('visivel'), 2600);
}

// Eventos Desktop (Mouse)
if (!IS_TOUCH) {
  document.addEventListener('mouseover', (e) => {
    const comp = e.target.closest('preco-global');
    if (comp) abrirTooltip(comp, e.clientX, e.clientY);
  });

  document.addEventListener('mousemove', (e) => {
    if (estado.componenteAtivo) {
      requestAnimationFrame(() => posicionarTooltipDesktop(e.clientX, e.clientY));
    }
  });

  document.addEventListener('mouseout', (e) => {
    const comp = e.target.closest('preco-global');
    if (comp && !comp.contains(e.relatedTarget)) fecharTooltip();
  });
}

// Eventos de Clique / Toque
document.addEventListener('click', async (e) => {
  const comp = e.target.closest('preco-global');

  // No celular, o primeiro toque abre a gaveta inferior
  if (IS_TOUCH && comp) {
    abrirTooltip(comp);
    return;
  }

  // No desktop, clicar copia a cotação
  if (!IS_TOUCH && comp) {
    const resumo = Object.keys(MOEDAS)
      .map((cod) => `${cod}: ${formatadores[cod].format(calcularValor(comp.valorBRL, cod))}`)
      .join(' | ');

    try {
      await navigator.clipboard.writeText(resumo);
      exibirToast(`Copiado: ${resumo}`);
    } catch {
      exibirToast('Não foi possível copiar.');
    }
  }
});

backdropMobile.addEventListener('click', fecharTooltip);

seletorMoeda.addEventListener('change', (e) => {
  estado.moedaBase = e.target.value;
  atualizarTodosComponentes();
});

checkIOF.addEventListener('change', (e) => {
  estado.incluirIOF = e.target.checked;
  atualizarTodosComponentes();
  if (estado.componenteAtivo) abrirTooltip(estado.componenteAtivo);
});

inicializarTaxas();