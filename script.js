/* ===== SELEÇÃO DE ELEMENTOS DO DOM ===== */
// Botão para alternar entre tema claro e escuro
const themeToggle = document.getElementById('theme-toggle');
// Botão principal para ganhar pontos ao clicar
const clickButton = document.getElementById('click-button');
// Botão para usar nitro manualmente e ganhar bônus de pontos
const useNitroButton = document.getElementById('use-nitro-button');
// Botão para resetar completamente o jogo
const resetButton = document.getElementById('reset-button');
// Displays para mostrar estatísticas
const pointsDisplay = document.getElementById('points');
const perClickDisplay = document.getElementById('per-click');
const nitroDisplay = document.getElementById('nitro');
const speedDisplay = document.getElementById('speed');
// Botões de upgrade selecionados dinamicamente
const upgradeButtons = document.querySelectorAll('.upgrade-button');
// Botão para carregar nitro até o máximo disponível
const nitroButton = document.getElementById('nitro-button');
// Constante de duração dos cookies em dias
const COOKIE_EXPIRATION_DAYS = 30;

/* ===== DEFINIÇÃO DE UPGRADES ===== */
// Objeto com todos os 6 tipos de upgrades disponíveis
// Cada upgrade tem: baseCost (custo inicial), bonus (valor ganho por clique), level (nível atual), max (nível máximo), type (tipo de efeito)
const upgrades = {
  // Pneus: aumenta 1 ponto por clique a cada nível
  tire: { label: 'Pneus esportivos', baseCost: 20, bonus: 1, level: 0, max: 50, type: 'click' },
  // Motor: aumenta 3 pontos por clique a cada nível
  engine: { label: 'Motor turbo', baseCost: 80, bonus: 3, level: 0, max: 50, type: 'click' },
  // Câmbio: aumenta 1.5 pontos por clique a cada nível
  transmission: { label: 'Câmbio automático', baseCost: 90, bonus: 1.5, level: 0, max: 50, type: 'click' },
  // Aerofólio: aumenta 15 km/h a cada nível
  spoiler: { label: 'Aerofólio', baseCost: 100, bonus: 15, level: 0, max: 50, type: 'speed' },
  // Suspensão: aumenta 12 km/h a cada nível
  suspension: { label: 'Suspensão esportiva', baseCost: 120, bonus: 12, level: 0, max: 50, type: 'speed' },
  // Nitro: aumenta 10 de capacidade máxima de nitro a cada nível
  nitro: { label: 'Nitro', baseCost: 150, bonus: 10, level: 0, max: 50, type: 'nitro' },
};

/* ===== VARIÁVEIS GLOBAIS DE ESTADO DO JOGO ===== */
// Pontos acumulados pelo jogador
let points = 0;
// Pontos ganhos por cada clique (afetado por upgrades de clique)
let perClick = 1;
// Quantidade de nitro disponível (max: upgrades.nitro.level * 10)
let nitro = 0;
// Tema atual: 'light' ou 'dark'
let theme = 'light';

/* ===== FUNÇÕES DE COOKIE (PERSISTÊNCIA) ===== */
// Define um cookie com nome, valor e dias de expiração
// Os valores são codificados para evitar problemas com caracteres especiais
function setCookie(name, value, days) {
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${date.toUTCString()}; path=/; SameSite=Lax`;
}

// Recupera o valor de um cookie pelo nome
// Retorna null se o cookie não existir
function getCookie(name) {
  const cookies = document.cookie.split('; ').map(cookie => cookie.split('='));
  const found = cookies.find(([key]) => key === name);
  return found ? decodeURIComponent(found[1]) : null;
}

/* ===== FUNÇÕES DE CALCULO E DESCRIÇÃO ===== */
// Calcula o custo de um upgrade baseado no nível atual
// Usa progressão exponencial: baseCost * 1.22^nivel
// Garante custo mínimo de 1
function getUpgradeCost(upgrade) {
  return Math.max(1, Math.round(upgrade.baseCost * Math.pow(1.22, upgrade.level)));
}

// Retorna a descrição do bônus de um upgrade
// Diferentes tipos: click (pontos), speed (velocidade), nitro (capacidade)
function getUpgradeDescription(upgrade) {
  if (upgrade.type === 'click') {
    return `+${upgrade.bonus} por clique`;
  } else if (upgrade.type === 'speed') {
    return `+${upgrade.bonus} km/h`;
  } else if (upgrade.type === 'nitro') {
    return `Ganha +${upgrade.bonus} nitro`;
  }
}

// Atualiza o texto do botão de tema baseado no tema atual
function updateThemeButtonText(currentTheme) {
  themeToggle.textContent = currentTheme === 'dark' ? 'Tema claro' : 'Tema escuro';
}

/* ===== FUNÇÕES DE PERSISTÊNCIA (SALVAR/CARREGAR) ===== */
// Salva o estado atual do jogo em cookies
// Armazena: pontos, pontos por clique, nitro, tema, níveis de todos os upgrades
function saveGame() {
  setCookie('cayenne-points', points, COOKIE_EXPIRATION_DAYS);
  setCookie('cayenne-per-click', perClick, COOKIE_EXPIRATION_DAYS);
  setCookie('cayenne-nitro', nitro, COOKIE_EXPIRATION_DAYS);
  setCookie('cayenne-theme', theme, COOKIE_EXPIRATION_DAYS);
  // Todos os níveis são salvos em um único JSON
  setCookie(
    'cayenne-upgrades',
    JSON.stringify({
      tire: upgrades.tire.level,
      engine: upgrades.engine.level,
      transmission: upgrades.transmission.level,
      spoiler: upgrades.spoiler.level,
      suspension: upgrades.suspension.level,
      nitro: upgrades.nitro.level,
    }),
    COOKIE_EXPIRATION_DAYS,
  );
}

// Carrega o estado do jogo a partir dos cookies
// Se nenhum cookie for encontrado, usa valores padrão
// Detecta preferência do sistema se nenhum tema foi salvo
function loadGame() {
  const storedPoints = parseInt(getCookie('cayenne-points'), 10);
  const storedPerClick = parseInt(getCookie('cayenne-per-click'), 10);
  const storedNitro = parseInt(getCookie('cayenne-nitro'), 10);
  const storedTheme = getCookie('cayenne-theme');
  const storedUpgrades = getCookie('cayenne-upgrades');

  // Carrega pontos ou usa 0 como padrão
  points = Number.isNaN(storedPoints) ? 0 : storedPoints;
  // Carrega pontos por clique ou usa 1 como padrão
  perClick = Number.isNaN(storedPerClick) ? 1 : storedPerClick;
  // Carrega nitro ou usa 0 como padrão
  nitro = Number.isNaN(storedNitro) ? 0 : storedNitro;
  // Detecta preferência do sistema para tema padrão
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  theme = storedTheme === 'dark' ? 'dark' : storedTheme === 'light' ? 'light' : prefersDark ? 'dark' : 'light';

  // Carrega níveis dos upgrades se existirem
  if (storedUpgrades) {
    try {
      const parsed = JSON.parse(storedUpgrades);
      Object.keys(parsed).forEach(key => {
        if (upgrades[key]) upgrades[key].level = Number(parsed[key]) || 0;
      });
    } catch (error) {
      console.warn('Falha ao carregar upgrades:', error);
    }
  }

  // Aplica o tema salvo e atualiza a interface
  applyTheme(theme, false);
  updateState();
}

function updateState() {
  // Recalcula pontos por clique: 1 base + bônus de upgrades do tipo "click"
  // tire (+1 por nível), engine (+3 por nível), transmission (+1.5 por nível)
  perClick = 1 + upgrades.tire.level * upgrades.tire.bonus + upgrades.engine.level * upgrades.engine.bonus + upgrades.transmission.level * upgrades.transmission.bonus;
  
  // Define velocidade base (200 km/h) e calcula bônus de upgrades tipo "speed"
  const baseSpeed = 200;
  const speedBonus = upgrades.spoiler.level * upgrades.spoiler.bonus + upgrades.suspension.level * upgrades.suspension.bonus;
  const finalSpeed = baseSpeed + speedBonus;
  
  // Atualiza displays de estatísticas principais
  pointsDisplay.textContent = points;
  perClickDisplay.textContent = perClick.toFixed(1);
  nitroDisplay.textContent = nitro;
  speedDisplay.textContent = `${finalSpeed} km/h`;

  // Atualiza cada botão de upgrade com informações atualizadas
  upgradeButtons.forEach(button => {
    const id = button.dataset.id;
    const upgrade = upgrades[id];
    const cost = getUpgradeCost(upgrade);
    const levelLabel = button.querySelector('.level');
    const detailLabel = button.querySelector('small');

    // Atualiza custo, nível e descrição
    button.querySelector('.price').textContent = `${cost} pts`;
    levelLabel.textContent = `Nível ${upgrade.level}/${upgrade.max}`;
    // Se atingiu máximo, mostra "Máximo alcançado", senão mostra descrição do bônus
    detailLabel.textContent = upgrade.level >= upgrade.max ? 'Máximo alcançado' : getUpgradeDescription(upgrade);
    // Desabilita se não tiver pontos suficientes ou já atingiu o máximo
    button.disabled = points < cost || upgrade.level >= upgrade.max;
    // Botões maxados ficam mais transparentes visualmente
    button.style.opacity = upgrade.level >= upgrade.max ? '0.55' : '1';
  });
  
  // Atualiza nitro: capacidade máxima é 10 por nível do upgrade nitro
  const maxNitro = upgrades.nitro.level * upgrades.nitro.bonus;
  // Desabilita botão carregar se já está no máximo
  nitroButton.disabled = nitro >= maxNitro;
  // Mostra cantidad atual e máxima no botão de carregar
  nitroButton.textContent = `Carregar Nitro (${nitro}/${maxNitro})`;
  // Desabilita usar nitro se quantidade é zero
  useNitroButton.disabled = nitro === 0;
}

/* ===== FUNÇÕES DE TEMA ===== */
// Aplica um tema à página (claro ou escuro)
// Define o atributo data-theme no body e atualiza o texto do botão
// Se save=true, também salva a preferência em cookie
function applyTheme(nextTheme, save = true) {
  // Define o tema no body (CSS usa var(--bg), etc)
  document.body.setAttribute('data-theme', nextTheme);
  // Atualiza o texto do botão toggle
  updateThemeButtonText(nextTheme);
  // Atualiza variável global
  theme = nextTheme;
  // Salva em cookie se solicitado
  if (save) setCookie('cayenne-theme', theme, COOKIE_EXPIRATION_DAYS);
}

/* ===== EVENT LISTENERS (INTERATIVIDADE) ===== */
// Botão de alternar tema: clica para mudar entre claro e escuro
themeToggle.addEventListener('click', () => {
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
  saveGame();
});

// Botão para carregar nitro: preenche nitro até o máximo disponível
nitroButton.addEventListener('click', () => {
  const maxNitro = upgrades.nitro.level * upgrades.nitro.bonus;
  // Se não estiver no máximo, completa
  if (nitro < maxNitro) {
    nitro = maxNitro;
    updateState();
    saveGame();
  }
});

// Botão de reset: reseta completamente o jogo após confirmação
resetButton.addEventListener('click', () => {
  // Pede confirmação do usuário antes de perder todos os dados
  if (confirm('Tem certeza que deseja resetar o jogo? Todos os dados serão perdidos.')) {
    // Reseta todas as estatísticas para valores iniciais
    points = 0;
    perClick = 1;
    nitro = 0;
    // Reseta todos os níveis de upgrades para 0
    Object.keys(upgrades).forEach(key => {
      upgrades[key].level = 0;
    });
    // Atualiza interface e salva no cookie
    updateState();
    saveGame();
  }
});

// Botão de usar nitro: ganha +5 pontos e consome 1 nitro
useNitroButton.addEventListener('click', () => {
  // Só funciona se tem nitro disponível
  if (nitro > 0) {
    // Ganha 5 pontos extra
    points += 5;
    // Consome 1 unidade de nitro
    nitro -= 1;
    // Atualiza interface e salva
    updateState();
    saveGame();
  }
});

// Botão de clique principal: o coração do jogo
clickButton.addEventListener('click', () => {
  // Ganha pontos baseado no bônus de clique (modificado por upgrades)
  points += perClick;
  // Se tem nitro disponível, ganha 5 pontos extras e consome 1 nitro
  if (nitro > 0) {
    points += 5;
    nitro -= 1;
  }
  // Atualiza interface e salva progresso
  updateState();
  saveGame();
});

// Listeners para cada botão de upgrade disponível
upgradeButtons.forEach(button => {
  button.addEventListener('click', () => {
    const id = button.dataset.id;
    const upgrade = upgrades[id];
    const cost = getUpgradeCost(upgrade);
    
    // Valida se pode comprar: tem pontos suficientes E não atingiu nível máximo
    if (points < cost || upgrade.level >= upgrade.max) return;

    // Deduz o custo dos pontos
    points -= cost;
    // Incrementa nível do upgrade
    upgrade.level += 1;

    // Se é upgrade de nitro, aumenta capacidade imediatamente
    if (upgrade.type === 'nitro') {
      nitro += upgrade.bonus;
    }

    // Atualiza interface e salva progresso
    updateState();
    saveGame();
  });
});

/* ===== INICIALIZAÇÃO DO JOGO ===== */
// Carrega o jogo salvo quando a página termina de carregar
// Restaura pontos, upgrades, tema e outras preferências do usuário
window.addEventListener('DOMContentLoaded', loadGame);
