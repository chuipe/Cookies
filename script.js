/*
================================================================================
                    GUIA COMPLETO DE COOKIES NESTE ARQUIVO
================================================================================

Este arquivo gerencia TODA A PERSISTÊNCIA do jogo usando COOKIES do navegador.
Os cookies são usados para salvar e recuperar o estado do jogo entre sessões.

┌─────────────────────────────────────────────────────────────────────────────┐
│                         LOCAIS ONDE COOKIES SÃO USADOS                      │
└─────────────────────────────────────────────────────────────────────────────┘

1. CRIAÇÃO DE COOKIES:
   • Linha: função setCookie() - Define e escreve cookies no navegador
   • Linha: função saveGame() - CRIA/ALTERA cookies com dados do jogo
   • Linha: função applyTheme() - CRIA/ALTERA cookie de tema

2. LEITURA/CITAÇÃO DE COOKIES:
   • Linha: função getCookie() - Recupera valores de cookies
   • Linha: função loadGame() - LÊ todos os cookies salvos ao iniciar o jogo

3. ALTERAÇÃO DE COOKIES:
   • clique em tema (themeToggle) - ALTERA cookie do tema
   • clique em carregar nitro (nitroButton) - ALTERA cookie de nitro
   • clique em reset (resetButton) - ALTERA todos os cookies para padrão
   • clique em usar nitro (useNitroButton) - ALTERA cookies de pontos e nitro
   • clique principal (clickButton) - ALTERA cookies de pontos e nitro
   • compra de upgrades (upgradeButtons) - ALTERA cookies de pontos, upgrades e nitro

4. ARMAZENAMENTO DE COOKIES:
   • Todos salvos através de setCookie() em saveGame()
   • Cookies salvos: cayenne-points, cayenne-per-click, cayenne-nitro, 
                     cayenne-theme, cayenne-upgrades
   • Expiração: 30 dias

================================================================================
                          COOKIES ARMAZENADOS:
================================================================================

• cayenne-points       → Pontos totais do jogador
• cayenne-per-click    → Pontos ganhos por clique (modificado por upgrades)
• cayenne-nitro        → Quantidade de nitro disponível
• cayenne-theme        → Tema preferido ('light' ou 'dark')
• cayenne-upgrades     → JSON com níveis de todos os 6 upgrades

================================================================================
*/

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
// ===== CRIAÇÃO E ARMAZENAMENTO DE COOKIES =====
// Define um cookie com nome, valor e dias de expiração
// Os valores são codificados para evitar problemas com caracteres especiais
// COOKIE CRIADO: Armazena dados do jogo no navegador do usuário
function setCookie(name, value, days) {
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  // ARMAZENAMENTO: Escreve o cookie no browser com data de expiração
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${date.toUTCString()}; path=/; SameSite=Lax`;
}

// ===== LEITURA/CITAÇÃO DE COOKIES =====
// Recupera o valor de um cookie pelo nome
// Retorna null se o cookie não existir
// COOKIE LIDO: Busca dados armazenados previamente no navegador
function getCookie(name) {
  // CITAÇÃO: Acessa document.cookie para ler todos os cookies salvos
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
// ===== SALVAMENTO DO JOGO EM COOKIES =====
// Salva o estado atual do jogo em cookies
// Armazena: pontos, pontos por clique, nitro, tema, níveis de todos os upgrades
function saveGame() {
  // COOKIE CRIADO/ALTERADO: Armazena pontos atuais do jogador
  setCookie('cayenne-points', points, COOKIE_EXPIRATION_DAYS);
  // COOKIE CRIADO/ALTERADO: Armazena bônus de pontos por clique (modificado por upgrades)
  setCookie('cayenne-per-click', perClick, COOKIE_EXPIRATION_DAYS);
  // COOKIE CRIADO/ALTERADO: Armazena quantidade de nitro disponível
  setCookie('cayenne-nitro', nitro, COOKIE_EXPIRATION_DAYS);
  // COOKIE CRIADO/ALTERADO: Armazena preferência de tema (light ou dark)
  setCookie('cayenne-theme', theme, COOKIE_EXPIRATION_DAYS);
  // COOKIE CRIADO/ALTERADO: Armazena níveis de todos os upgrades em um JSON
  // Todos os níveis são salvos em um único JSON para organização
  setCookie(
    'cayenne-upgrades',
    JSON.stringify({
      tire: upgrades.tire.level,                    // NÍVEL SALVO: Pneus esportivos
      engine: upgrades.engine.level,                // NÍVEL SALVO: Motor turbo
      transmission: upgrades.transmission.level,    // NÍVEL SALVO: Câmbio automático
      spoiler: upgrades.spoiler.level,              // NÍVEL SALVO: Aerofólio
      suspension: upgrades.suspension.level,        // NÍVEL SALVO: Suspensão esportiva
      nitro: upgrades.nitro.level,                  // NÍVEL SALVO: Upgrade de Nitro
    }),
    COOKIE_EXPIRATION_DAYS,
  );
}

// ===== CARREGAMENTO DO JOGO A PARTIR DOS COOKIES =====
// Carrega o estado do jogo a partir dos cookies
// Se nenhum cookie for encontrado, usa valores padrão
// Detecta preferência do sistema se nenhum tema foi salvo
function loadGame() {
  // COOKIES CITADOS/LIDOS: Recupera os valores armazenados previamente
  const storedPoints = parseInt(getCookie('cayenne-points'), 10);      // LEITURA: pontos salvos
  const storedPerClick = parseInt(getCookie('cayenne-per-click'), 10); // LEITURA: pontos por clique salvos
  const storedNitro = parseInt(getCookie('cayenne-nitro'), 10);        // LEITURA: nitro salvo
  const storedTheme = getCookie('cayenne-theme');                      // LEITURA: tema preferido salvo
  const storedUpgrades = getCookie('cayenne-upgrades');               // LEITURA: níveis dos upgrades salvos

  // APLICANDO VALORES DOS COOKIES: Restaura estado do jogo
  // Carrega pontos ou usa 0 como padrão
  points = Number.isNaN(storedPoints) ? 0 : storedPoints;           // VALOR DO COOKIE APLICADO
  // Carrega pontos por clique ou usa 1 como padrão
  perClick = Number.isNaN(storedPerClick) ? 1 : storedPerClick;     // VALOR DO COOKIE APLICADO
  // Carrega nitro ou usa 0 como padrão
  nitro = Number.isNaN(storedNitro) ? 0 : storedNitro;              // VALOR DO COOKIE APLICADO
  // Detecta preferência do sistema para tema padrão
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  theme = storedTheme === 'dark' ? 'dark' : storedTheme === 'light' ? 'light' : prefersDark ? 'dark' : 'light'; // TEMA DO COOKIE APLICADO

  // CARREGAMENTO DE UPGRADES A PARTIR DO COOKIE: Restaura níveis de todos os upgrades
  if (storedUpgrades) {
    try {
      const parsed = JSON.parse(storedUpgrades);
      Object.keys(parsed).forEach(key => {
        if (upgrades[key]) upgrades[key].level = Number(parsed[key]) || 0; // NÍVEL DO UPGRADE DO COOKIE APLICADO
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
// ===== APLICAÇÃO E SALVAMENTO DE TEMA =====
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
  // COOKIE CRIADO/ALTERADO: Salva preferência de tema em cookie se solicitado
  if (save) setCookie('cayenne-theme', theme, COOKIE_EXPIRATION_DAYS);
}

/* ===== EVENT LISTENERS (INTERATIVIDADE) ===== */
// ===== ALTERAÇÃO DE TEMA E SALVAMENTO EM COOKIE =====
// Botão de alternar tema: clica para mudar entre claro e escuro
themeToggle.addEventListener('click', () => {
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);  // COOKIE ALTERADO: Tema salvo nessa função
  saveGame();             // COOKIES ALTERADOS: Atualiza todos os cookies do jogo
});

// ===== ALTERAÇÃO DE NITRO E SALVAMENTO EM COOKIE =====
// Botão para carregar nitro: preenche nitro até o máximo disponível
nitroButton.addEventListener('click', () => {
  const maxNitro = upgrades.nitro.level * upgrades.nitro.bonus;
  // Se não estiver no máximo, completa
  if (nitro < maxNitro) {
    nitro = maxNitro;
    updateState();
    saveGame();  // COOKIE ALTERADO: Valor de nitro atualizado e salvo em cookie
  }
});

// ===== RESET COMPLETO E LIMPEZA DE COOKIES =====
// Botão de reset: reseta completamente o jogo após confirmação
resetButton.addEventListener('click', () => {
  // Pede confirmação do usuário antes de perder todos os dados
  if (confirm('Tem certeza que deseja resetar o jogo? Todos os dados serão perdidos.')) {
    // Reseta todas as estatísticas para valores iniciais
    points = 0;        // COOKIES SERÃO ALTERADOS: pontos reset para 0
    perClick = 1;      // COOKIES SERÃO ALTERADOS: bônus reset para 1
    nitro = 0;         // COOKIES SERÃO ALTERADOS: nitro reset para 0
    // Reseta todos os níveis de upgrades para 0
    Object.keys(upgrades).forEach(key => {
      upgrades[key].level = 0;  // COOKIES SERÃO ALTERADOS: todos os níveis reset para 0
    });
    // Atualiza interface e salva no cookie
    updateState();
    saveGame();  // COOKIES ALTERADOS: Todos os valores reset salvos em cookies
  }
});

// ===== ALTERAÇÃO DE PONTOS E NITRO COM SALVAMENTO EM COOKIE =====
// Botão de usar nitro: ganha +5 pontos e consome 1 nitro
useNitroButton.addEventListener('click', () => {
  // Só funciona se tem nitro disponível
  if (nitro > 0) {
    // COOKIES SERÃO ALTERADOS: Incrementa pontos
    points += 5;  // Aumenta em 5 pontos
    // COOKIES SERÃO ALTERADOS: Consome nitro
    nitro -= 1;   // Diminui 1 unidade de nitro
    // Atualiza interface e salva
    updateState();
    saveGame();  // COOKIES ALTERADOS: Novos valores de pontos e nitro salvos
  }
});

// ===== ALTERAÇÃO DE PONTOS A CADA CLIQUE COM SALVAMENTO EM COOKIE =====
// Botão de clique principal: o coração do jogo
clickButton.addEventListener('click', () => {
  // COOKIES SERÃO ALTERADOS: Incrementa pontos
  points += perClick;  // Ganha pontos baseado no bônus de clique (modificado por upgrades)
  // Se tem nitro disponível, ganha 5 pontos extras e consome 1 nitro
  if (nitro > 0) {
    points += 5;  // COOKIES SERÃO ALTERADOS: Bônus de nitro
    nitro -= 1;   // COOKIES SERÃO ALTERADOS: Consome nitro
  }
  // Atualiza interface e salva progresso
  updateState();
  saveGame();  // COOKIES ALTERADOS: Novos valores de pontos e nitro salvos
});

// ===== ALTERAÇÃO DE UPGRADES E SALVAMENTO EM COOKIE =====
// Listeners para cada botão de upgrade disponível
upgradeButtons.forEach(button => {
  button.addEventListener('click', () => {
    const id = button.dataset.id;
    const upgrade = upgrades[id];
    const cost = getUpgradeCost(upgrade);
    
    // Valida se pode comprar: tem pontos suficientes E não atingiu nível máximo
    if (points < cost || upgrade.level >= upgrade.max) return;

    // COOKIES SERÃO ALTERADOS: Deduz o custo dos pontos
    points -= cost;
    // COOKIES SERÃO ALTERADOS: Incrementa nível do upgrade
    upgrade.level += 1;

    // Se é upgrade de nitro, aumenta capacidade imediatamente
    if (upgrade.type === 'nitro') {
      nitro += upgrade.bonus;  // COOKIES SERÃO ALTERADOS: Aumenta nitro máximo
    }

    // Atualiza interface e salva progresso
    updateState();
    saveGame();  // COOKIES ALTERADOS: Novo nível de upgrade, pontos e nitro salvos em cookie
  });
});

/* ===== INICIALIZAÇÃO DO JOGO ===== */
// ===== CARREGAMENTO INICIAL DO JOGO A PARTIR DOS COOKIES =====
// Carrega o jogo salvo quando a página termina de carregar
// Restaura pontos, upgrades, tema e outras preferências do usuário
// COOKIES LIDOS: Todos os cookies são recuperados e aplicados nesta função
window.addEventListener('DOMContentLoaded', loadGame);
