// Aguarda o HTML ser completamente carregado pelo navegador antes de executar
document.addEventListener('DOMContentLoaded', () => {
    configurarNavegacao();
});

function configurarNavegacao() {
    // Busca todos os botões do menu e todas as telas (seções) do sistema
    const botoesMenu = document.querySelectorAll('.menu-btn');
    const secoes = document.querySelectorAll('.page-section');

    botoesMenu.forEach(botao => {
        botao.addEventListener('click', (evento) => {
            evento.preventDefault(); // Evita recarregamentos indesejados caso seja uma tag <a>

            // 1. Remove a marcação de 'ativo' de todos os botões e adiciona no clicado
            botoesMenu.forEach(btn => btn.classList.remove('active'));
            botao.classList.add('active');

            // 2. Esconde todas as seções de conteúdo
            secoes.forEach(secao => {
                secao.style.display = 'none';
            });

            // 3. Descobre qual tela deve ser aberta lendo o atributo 'data-target'
            const alvoId = botao.getAttribute('data-target');
            const telaAlvo = document.getElementById(alvoId);

            // 4. Exibe a tela correta
            if (telaAlvo) {
                telaAlvo.style.display = 'block';
            }
        });
    });
}