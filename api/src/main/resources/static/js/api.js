let idProjetoAbertoAtual = null;

// --- HELPERS DE SEGURANÇA (XSS, CSRF E SESSÃO) ---
function escaparHTML(valor) {
    if (valor === null || valor === undefined) return '';
    return String(valor)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function obterCookie(nome) {
    const prefixo = nome + '=';
    const partes = document.cookie.split(';');
    for (let parte of partes) {
        parte = parte.trim();
        if (parte.startsWith(prefixo)) {
            return decodeURIComponent(parte.substring(prefixo.length));
        }
    }
    return '';
}

async function fetchSeguro(url, opcoes = {}) {
    const metodo = (opcoes.method || 'GET').toUpperCase();
    const headers = new Headers(opcoes.headers || {});

    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(metodo)) {
        const csrfToken = obterCookie('XSRF-TOKEN');
        if (csrfToken) {
            headers.set('X-XSRF-TOKEN', csrfToken);
        }
    }

    const resposta = await fetch(url, {
        ...opcoes,
        headers,
        credentials: 'same-origin'
    });

    if (resposta.status === 401 || (resposta.redirected && resposta.url.includes('/login.html'))) {
        window.location.href = '/login.html';
        throw new Error('Sessão expirada. Redirecionando para login.');
    }

    return resposta;
}

async function fazerLogout() {
    try {
        await fetchSeguro('/logout', { method: 'POST' });
    } catch (erro) {
        console.error('Erro ao encerrar sessão:', erro);
    } finally {
        window.location.href = '/login.html?logout=true';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // --- Dashboard ---
    carregarDashboard();

    // --- Empresas ---
    listarEmpresas();

    // Mapeia o formulário assim que a página carrega
    const formEmpresa = document.getElementById('form-empresa');
    if (formEmpresa) {
        formEmpresa.addEventListener('submit', salvarEmpresa);
    }

    // --- Projetos ---
    carregarEmpresasNoSelect(); // Alimenta o <select> com as empresas do banco
    listarProjetos();           // Monta a tabela de projetos

    const formProjeto = document.getElementById('form-projeto');
    if (formProjeto) {
        formProjeto.addEventListener('submit', salvarProjeto);
    }

    // --- Tarefas ---
    carregarProjetosNoSelect(); // Carrega os projetos no select de tarefas
    listarTarefas(); // Lista a tabela

    const formTarefa = document.getElementById('form-tarefa');
    if (formTarefa) formTarefa.addEventListener('submit', salvarTarefa);

    // A MÁGICA: Escuta quando o usuário escolhe um projeto para carregar as tarefas dependentes
    const selectProjetoDaTarefa = document.getElementById('projetoTarefa');
    if (selectProjetoDaTarefa) {
        selectProjetoDaTarefa.addEventListener('change', function() {
            carregarTarefasDependentes(this.value);
        });
    }
});

async function salvarEmpresa(evento) {
    evento.preventDefault();

    // Lê o ID invisível (se estiver preenchido, é edição. Se estiver vazio, é cadastro)
    const id = document.getElementById('empresaId').value;

    const empresaData = {
        nomeEmpresa: document.getElementById('nomeEmpresa').value,
        setorAtuacao: document.getElementById('setorAtuacao').value,
        contatoGerencial: document.getElementById('contatoGerencial').value,
        contatoOperacional: document.getElementById('contatoOperacional').value
    };

    // Define dinamicamente o método HTTP e a URL
    const metodo = id ? 'PUT' : 'POST';
    const url = id ? `/empresas/${encodeURIComponent(id)}` : '/empresas';

    try {
        const resposta = await fetchSeguro(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(empresaData)
        });

        if (resposta.ok || resposta.status === 201) {
            alert(id ? 'Empresa atualizada com sucesso!' : 'Empresa cadastrada com sucesso!');
            limparFormulario();
            listarEmpresas();
            carregarEmpresasNoSelect();
        } else {
            alert('Erro ao salvar. Status: ' + resposta.status);
        }
    } catch (erro) {
        console.error('Erro de requisição:', erro);
    }
}

async function listarEmpresas() {
    try {
        const resposta = await fetchSeguro('/empresas');
        if (!resposta.ok) throw new Error('Erro ao buscar empresas');

        const empresas = await resposta.json();
        const corpoTabela = document.getElementById('corpo-tabela-empresas');

        // Limpa a tabela antes de preencher
        corpoTabela.innerHTML = '';

        // Percorre a lista que veio do banco e cria uma linha para cada uma
        empresas.forEach(empresa => {
            const idSeguro = Number(empresa.id);
            const linha = document.createElement('tr');
            linha.innerHTML = `
                <td>${escaparHTML(idSeguro)}</td>
                <td>${escaparHTML(empresa.nomeEmpresa)}</td>
                <td>${escaparHTML(empresa.setorAtuacao || '-')}</td>
                <td>${escaparHTML(empresa.contatoGerencial || '-')}</td>
                <td>${escaparHTML(empresa.contatoOperacional || '-')}</td>
                <td>
                    <button onclick="prepararEdicao(${idSeguro})" class="btn-acao btn-alerta">Editar</button>
                    <button onclick="excluirEmpresa(${idSeguro})" class="btn-acao btn-perigo">Excluir</button>
                </td>
            `;
            corpoTabela.appendChild(linha);
        });
    } catch (erro) {
        console.error('Falha ao carregar a lista:', erro);
    }
}

async function excluirEmpresa(id) {
    // Adiciona uma camada de segurança para evitar exclusões acidentais
    if (!confirm('Tem certeza que deseja excluir esta empresa?')) {
        return;
    }

    try {
        const resposta = await fetchSeguro(`/empresas/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });

        if (resposta.ok || resposta.status === 204) {
            // Se deu certo, recarrega a tabela automaticamente para sumir com a linha
            listarEmpresas();
        } else {
            alert('Erro ao excluir a empresa. Status: ' + resposta.status);
        }
    } catch (erro) {
        console.error('Falha de comunicação:', erro);
        alert('Erro ao conectar com o servidor.');
    }
}

async function prepararEdicao(id) {
    try {
        const resposta = await fetchSeguro(`/empresas/${encodeURIComponent(id)}`);
        if (resposta.ok) {
            const empresa = await resposta.json();

            // Preenche o formulário com os dados vindos do banco
            document.getElementById('empresaId').value = empresa.id;
            document.getElementById('nomeEmpresa').value = empresa.nomeEmpresa;
            document.getElementById('setorAtuacao').value = empresa.setorAtuacao;
            document.getElementById('contatoGerencial').value = empresa.contatoGerencial;
            document.getElementById('contatoOperacional').value = empresa.contatoOperacional;

            // Muda o texto do botão para indicar que é uma edição
            document.getElementById('btn-salvar-empresa').textContent = 'Atualizar Empresa';

            // Rola a página para cima suavemente
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    } catch (erro) {
        console.error('Erro ao buscar empresa:', erro);
    }
}

function limparFormulario() {
    try {
        document.getElementById('form-empresa').reset();

        const campoId = document.getElementById('empresaId');
        if (campoId) campoId.value = '';

        const btnSalvar = document.getElementById('btn-salvar-empresa');
        if (btnSalvar) btnSalvar.textContent = 'Salvar Empresa';
    } catch (erro) {
        console.error('Falha ao tentar limpar o formulário:', erro);
    }
}

// Carregar Empresas no <select> do formulário de Projetos
async function carregarEmpresasNoSelect() {
    try {
        const resposta = await fetchSeguro('/empresas');
        if (!resposta.ok) return;

        const empresas = await resposta.json();
        const select = document.getElementById('empresaProjeto');

        // Mantém a opção padrão e adiciona as do banco
        select.innerHTML = '<option value="">Selecione uma empresa...</option>';
        empresas.forEach(empresa => {
            const option = document.createElement('option');
            option.value = empresa.id;
            option.textContent = empresa.nomeEmpresa;
            select.appendChild(option);
        });
    } catch (erro) {
        console.error('Erro ao carregar empresas no select:', erro);
    }
}

// Listar Projetos na Tabela
async function listarProjetos() {
    try {
        const resposta = await fetchSeguro('/projetos', { cache: 'no-store' });
        if (!resposta.ok) return;

        const projetos = await resposta.json();
        const corpoTabela = document.getElementById('corpo-tabela-projetos');
        if (!corpoTabela) return;

        corpoTabela.innerHTML = '';

        projetos.forEach(projeto => {
            const idSeguro = Number(projeto.id);
            const linha = document.createElement('tr');
            // projeto.empresa.nomeEmpresa acessa o objeto aninhado que o Java devolve
            const nomeEmpresa = projeto.empresa ? projeto.empresa.nomeEmpresa : '-';
            const progressoTexto = projeto.percentualConclusao != null ? `${Number(projeto.percentualConclusao)}%` : '-';

            linha.innerHTML = `
                <td>${escaparHTML(idSeguro)}</td>
                <td>${escaparHTML(projeto.nomeProjeto)}</td>
                <td>${escaparHTML(nomeEmpresa)}</td>
                <td>${escaparHTML(projeto.statusAtual || '-')}</td>
                <td>${escaparHTML(progressoTexto)}</td>
                <td>
                    <button onclick="abrirWorkspaceProjeto(${idSeguro})" class="btn-acao btn-primario">Abrir</button>
                    <button onclick="prepararEdicaoProjeto(${idSeguro})" class="btn-acao btn-secundario">Editar</button>
                    <button onclick="excluirProjeto(${idSeguro})" class="btn-acao btn-perigo">Excluir</button>
                </td>
            `;
            corpoTabela.appendChild(linha);
        });
    } catch (erro) {
        console.error('Erro ao listar projetos:', erro);
    }
}

// Salvar ou Atualizar Projeto
async function salvarProjeto(evento) {
    evento.preventDefault();

    const campoId = document.getElementById('projetoId');
    const id = campoId ? campoId.value : '';

    // Estrutura exata exigida pelo Spring Boot para o mapeamento
    const projetoData = {
        empresa: { id: document.getElementById('empresaProjeto').value },
        nomePrograma: document.getElementById('nomePrograma').value || null,
        nomeProjeto: document.getElementById('nomeProjeto').value,
        statusAtual: document.getElementById('statusAtual').value,
        percentualConclusao: document.getElementById('percentualConclusao').value || null,
        dataPrevInicio: document.getElementById('dataPrevInicio').value || null,
        dataPrevFim: document.getElementById('dataPrevFim').value || null,
        dataRealInicio: document.getElementById('dataRealInicio').value || null,
        dataRealFim: document.getElementById('dataRealFim').value || null,
        custoProjeto: document.getElementById('custoProjeto').value || null,
        valorConsultoria: document.getElementById('valorConsultoria').value || null,
        metodoProjeto: document.getElementById('metodoProjeto').value || null,
        objetivoProjeto: document.getElementById('objetivoProjeto').value || null,
        resultadosEsperados: document.getElementById('resultadosEsperados').value || null,
        resultadosAlcancados: document.getElementById('resultadosAlcancados').value || null,
        equipeAlocada: document.getElementById('equipeAlocada').value || null,
        observacoes: document.getElementById('observacoes').value || null
    };

    const metodo = id ? 'PUT' : 'POST';
    const url = id ? `/projetos/${encodeURIComponent(id)}` : '/projetos';

    try {
        const resposta = await fetchSeguro(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(projetoData)
        });

        if (resposta.ok || resposta.status === 201) {
            alert(id ? 'Projeto atualizado!' : 'Projeto cadastrado!');
            limparFormularioProjeto();
            await listarProjetos();
        } else {
            alert('Erro ao salvar projeto. Status: ' + resposta.status);
        }
    } catch (erro) {
        console.error('Erro requisição de projeto:', erro);
    }
}

// Preparar Edição
async function prepararEdicaoProjeto(id) {
    try {
        const resposta = await fetchSeguro(`/projetos/${encodeURIComponent(id)}`);
        if (resposta.ok) {
            const projeto = await resposta.json();

            document.getElementById('projetoId').value = projeto.id;
            if (projeto.empresa) document.getElementById('empresaProjeto').value = projeto.empresa.id;

            document.getElementById('nomePrograma').value = projeto.nomePrograma || '';
            document.getElementById('nomeProjeto').value = projeto.nomeProjeto || '';
            document.getElementById('statusAtual').value = projeto.statusAtual || '';
            document.getElementById('percentualConclusao').value = projeto.percentualConclusao || '';
            document.getElementById('dataPrevInicio').value = projeto.dataPrevInicio || '';
            document.getElementById('dataPrevFim').value = projeto.dataPrevFim || '';
            document.getElementById('dataRealInicio').value = projeto.dataRealInicio || '';
            document.getElementById('dataRealFim').value = projeto.dataRealFim || '';
            document.getElementById('custoProjeto').value = projeto.custoProjeto || '';
            document.getElementById('valorConsultoria').value = projeto.valorConsultoria || '';
            document.getElementById('metodoProjeto').value = projeto.metodoProjeto || '';
            document.getElementById('objetivoProjeto').value = projeto.objetivoProjeto || '';
            document.getElementById('resultadosEsperados').value = projeto.resultadosEsperados || '';
            document.getElementById('resultadosAlcancados').value = projeto.resultadosAlcancados || '';
            document.getElementById('equipeAlocada').value = projeto.equipeAlocada || '';
            document.getElementById('observacoes').value = projeto.observacoes || '';

            document.getElementById('btn-salvar-projeto').textContent = 'Atualizar Projeto';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    } catch (erro) {
        console.error('Erro ao buscar projeto:', erro);
    }
}

// Excluir Projeto
async function excluirProjeto(id) {
    if (!confirm('Excluir este projeto permanentemente?')) return;

    try {
        const resposta = await fetchSeguro(`/projetos/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (resposta.ok || resposta.status === 204) {
            listarProjetos();
        } else {
            alert('Erro ao excluir projeto.');
        }
    } catch (erro) {
        console.error('Erro ao excluir:', erro);
    }
}

// Limpar Formulário
function limparFormularioProjeto() {
    document.getElementById('form-projeto').reset();
    document.getElementById('projetoId').value = '';
    document.getElementById('btn-salvar-projeto').textContent = 'Salvar Projeto';
}

// 1. Carregar Projetos no Select Principal
async function carregarProjetosNoSelect() {
    try {
        const resposta = await fetchSeguro('/projetos');
        if (!resposta.ok) return;

        const projetos = await resposta.json();
        const select = document.getElementById('projetoTarefa');
        if (!select) return;

        select.innerHTML = '<option value="">Selecione um projeto...</option>';
        projetos.forEach(projeto => {
            const option = document.createElement('option');
            option.value = projeto.id;
            option.textContent = projeto.nomeProjeto;
            select.appendChild(option);
        });
    } catch (erro) {
        console.error('Erro ao carregar projetos:', erro);
    }
}

// 2. Carregar Tarefas Dependentes (Reativo ao Projeto Selecionado)
async function carregarTarefasDependentes(idProjeto) {
    const select = document.getElementById('tarefaDependente');
    select.innerHTML = '<option value="">Nenhuma dependência</option>';

    if (!idProjeto) return; // Se nenhum projeto foi selecionado, deixa vazio

    try {
        // Usa a rota customizada que busca apenas as tarefas daquele projeto
        const resposta = await fetchSeguro(`/tarefas/projeto/${encodeURIComponent(idProjeto)}`);
        if (!resposta.ok) return;

        const tarefas = await resposta.json();
        const tarefaAtualId = document.getElementById('tarefaId').value;

        tarefas.forEach(tarefa => {
            // Impede que a tarefa dependa dela mesma (Loop infinito)
            if (tarefa.id.toString() !== tarefaAtualId) {
                const option = document.createElement('option');
                option.value = tarefa.id;
                option.textContent = tarefa.nomeTarefa;
                select.appendChild(option);
            }
        });
    } catch (erro) {
        console.error('Erro ao carregar dependências:', erro);
    }
}

// 3. Listar Tarefas na Tabela
async function listarTarefas() {
    try {
        const resposta = await fetchSeguro('/tarefas', { cache: 'no-store' });
        if (!resposta.ok) return;

        const tarefas = await resposta.json();
        const corpoTabela = document.getElementById('corpo-tabela-tarefas');
        if (!corpoTabela) return;

        corpoTabela.innerHTML = '';

        tarefas.forEach(tarefa => {
            const idSeguro = Number(tarefa.id);
            const linha = document.createElement('tr');
            const nomeProjeto = tarefa.projeto ? tarefa.projeto.nomeProjeto : '-';

            // Tratamento visual para as datas do backend
            const inicio = tarefa.dataInicio ? tarefa.dataInicio.split('-').reverse().join('/') : '-';
            const fim = tarefa.dataFim ? tarefa.dataFim.split('-').reverse().join('/') : '-';

            linha.innerHTML = `
                <td>${escaparHTML(idSeguro)}</td>
                <td>${escaparHTML(tarefa.nomeTarefa)}</td>
                <td>${escaparHTML(nomeProjeto)}</td>
                <td>${escaparHTML(inicio)}</td>
                <td>${escaparHTML(fim)}</td>
                <td>${escaparHTML(tarefa.statusTarefa || '-')}</td>
                <td>
                    <button onclick="prepararEdicaoTarefa(${idSeguro})" class="btn-acao btn-secundario">Editar</button>
                    <button onclick="excluirTarefa(${idSeguro})" class="btn-acao btn-perigo">Excluir</button>
                </td>
            `;
            corpoTabela.appendChild(linha);
        });
    } catch (erro) {
        console.error('Erro ao listar tarefas:', erro);
    }
}

// 4. Salvar ou Atualizar Tarefa
async function salvarTarefa(evento) {
    evento.preventDefault();

    const id = document.getElementById('tarefaId').value;
    const idDependente = document.getElementById('tarefaDependente').value;

    const tarefaData = {
        projeto: { id: document.getElementById('projetoTarefa').value },
        nomeTarefa: document.getElementById('nomeTarefa').value,
        responsavel: document.getElementById('responsavelTarefa').value || null,
        statusTarefa: document.getElementById('statusTarefa').value,
        dataInicio: document.getElementById('dataInicioTarefa').value || null,
        dataFim: document.getElementById('dataFimTarefa').value || null,
        // Só envia o objeto tarefaDependente se o usuário selecionou algo
        tarefaDependente: idDependente ? { id: idDependente } : null
    };

    const metodo = id ? 'PUT' : 'POST';
    const url = id ? `/tarefas/${encodeURIComponent(id)}` : '/tarefas';

    try {
        const resposta = await fetchSeguro(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(tarefaData)
        });

        if (resposta.ok || resposta.status === 201) {
            alert(id ? 'Tarefa atualizada!' : 'Tarefa cadastrada!');
            limparFormularioTarefa();
            await listarTarefas();
        } else {
            alert('Erro ao salvar tarefa. Status: ' + resposta.status);
        }
    } catch (erro) {
        console.error('Erro requisição de tarefa:', erro);
    }
}

// 5. Preparar Edição
async function prepararEdicaoTarefa(id) {
    try {
        const resposta = await fetchSeguro(`/tarefas/${encodeURIComponent(id)}`);
        if (resposta.ok) {
            const tarefa = await resposta.json();

            document.getElementById('tarefaId').value = tarefa.id;

            if (tarefa.projeto) {
                document.getElementById('projetoTarefa').value = tarefa.projeto.id;
                // Carrega as dependências compatíveis com este projeto
                await carregarTarefasDependentes(tarefa.projeto.id);
            }

            document.getElementById('nomeTarefa').value = tarefa.nomeTarefa || '';
            document.getElementById('responsavelTarefa').value = tarefa.responsavel || '';
            document.getElementById('statusTarefa').value = tarefa.statusTarefa || '';
            document.getElementById('dataInicioTarefa').value = tarefa.dataInicio || '';
            document.getElementById('dataFimTarefa').value = tarefa.dataFim || '';

            if (tarefa.tarefaDependente) {
                document.getElementById('tarefaDependente').value = tarefa.tarefaDependente.id;
            } else {
                document.getElementById('tarefaDependente').value = '';
            }

            document.getElementById('btn-salvar-tarefa').textContent = 'Atualizar Tarefa';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    } catch (erro) {
        console.error('Erro ao buscar tarefa:', erro);
    }
}

// 6. Excluir Tarefa
async function excluirTarefa(id) {
    if (!confirm('Excluir esta tarefa? Atenção: Se outras tarefas dependerem desta, pode haver erro de banco.')) return;

    try {
        const resposta = await fetchSeguro(`/tarefas/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (resposta.ok || resposta.status === 204) {
            listarTarefas();
        } else {
            alert('Erro ao excluir. Verifique se existem dependências.');
        }
    } catch (erro) {
        console.error('Erro ao excluir:', erro);
    }
}

// 7. Limpar Formulário
function limparFormularioTarefa() {
    document.getElementById('form-tarefa').reset();
    document.getElementById('tarefaId').value = '';
    document.getElementById('tarefaDependente').innerHTML = '<option value="">Nenhuma dependência</option>';
    document.getElementById('btn-salvar-tarefa').textContent = 'Salvar Tarefa';
}

async function abrirWorkspaceProjeto(idProjeto) {
    try {
        // 1. Busca os detalhes do Projeto
        const resProjeto = await fetchSeguro(`/projetos/${encodeURIComponent(idProjeto)}`);
        if (!resProjeto.ok) throw new Error('Projeto não encontrado');

        const projeto = await resProjeto.json();
        idProjetoAbertoAtual = projeto.id;

        // 2. Preenche o Cabeçalho Rápido (IDs CORRIGIDOS AQUI)
        document.getElementById('ws-nome-projeto-topo').textContent = projeto.nomeProjeto || 'Sem Nome';
        document.getElementById('ws-empresa').textContent = projeto.empresa ? projeto.empresa.nomeEmpresa : '-';
        const statusProj = projeto.statusAtual || 'Não definido';
        document.getElementById('ws-status').innerHTML = `<span style="${obterEstiloBadgeStatus(statusProj)}">${escaparHTML(statusProj)}</span>`;
        document.getElementById('ws-progresso').textContent = (projeto.percentualConclusao || 0) + '%';

        const formatarMoeda = valor => valor ? `R$ ${valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}` : '-';
        document.getElementById('ws-custo').textContent = formatarMoeda(projeto.custoProjeto);

        const inicio = projeto.dataPrevInicio ? projeto.dataPrevInicio.split('-').reverse().join('/') : '?';
        const fim = projeto.dataPrevFim ? projeto.dataPrevFim.split('-').reverse().join('/') : '?';
        document.getElementById('ws-periodo').textContent = `${inicio} até ${fim}`;

        // 3. Preenche e trava o formulário de edição (com os novos IDs 'ws-')
        preencherEBloquearFormulario(projeto);

        // 4. Busca e preenche a Lista de Tarefas (apenas deste projeto)
        carregarTarefasDoWorkspace(projeto.id);

        // Oculta a listagem e mostra o Workspace
        document.querySelectorAll('.page-section').forEach(sec => sec.style.display = 'none');
        document.getElementById('tela-detalhes-projeto').style.display = 'block';

    } catch (erro) {
        console.error('Erro ao abrir projeto:', erro);
        alert('Falha ao carregar os dados.');
    }
}

// Função para buscar as tarefas usando aquele endpoint customizado do Java
async function carregarTarefasDoWorkspace(idProjeto) {
    try {
        const resposta = await fetchSeguro(`/tarefas/projeto/${encodeURIComponent(idProjeto)}`);
        if (!resposta.ok) return;

        const tarefas = await resposta.json();
        const corpoTabela = document.getElementById('ws-corpo-tarefas');
        corpoTabela.innerHTML = '';

        if (tarefas.length === 0) {
            corpoTabela.innerHTML = `<tr><td colspan="6" style="text-align:center;">Nenhuma tarefa cadastrada.</td></tr>`;
            return;
        }

        tarefas.forEach(tarefa => {
            const idSeguro = Number(tarefa.id);
            const linha = document.createElement('tr');
            const inicio = tarefa.dataInicio ? tarefa.dataInicio.split('-').reverse().join('/') : '-';
            const fim = tarefa.dataFim ? tarefa.dataFim.split('-').reverse().join('/') : '-';
            const statusSeguro = tarefa.statusTarefa || 'A Fazer';

            linha.innerHTML = `
                <td>${escaparHTML(idSeguro)}</td>
                <td>${escaparHTML(tarefa.nomeTarefa)}</td>
                <td>${escaparHTML(inicio)}</td>
                <td>${escaparHTML(fim)}</td>
                <td><span style="${obterEstiloBadgeStatus(statusSeguro)}">${escaparHTML(statusSeguro)}</span></td>
                <td>
                    <button onclick="editarTarefaWorkspace(${idSeguro})" class="btn-acao btn-secundario">Editar</button>
                    <button onclick="excluirTarefaWorkspace(${idSeguro})" class="btn-acao btn-perigo">Excluir</button>
                </td>
            `;
            corpoTabela.appendChild(linha);
        });

        renderizarGraficoGantt(tarefas);
    } catch (erro) {
        console.error('Erro ao carregar tarefas do workspace:', erro);
    }
}

function alternarEdicaoProjeto() {
    const areaEdicao = document.getElementById('ws-area-edicao');
    if (areaEdicao.style.display === 'none') {
        areaEdicao.style.display = 'block';
        // Aqui você chamaria a função que preenche o form com os dados do projeto atual
        window.scrollTo({ top: areaEdicao.offsetTop, behavior: 'smooth' });
    } else {
        areaEdicao.style.display = 'none';
    }
}

function voltarParaProjetos() {
    // 1. Esconde todas as telas
    document.querySelectorAll('.page-section').forEach(sec => sec.style.display = 'none');

    // 2. Mostra apenas a tela de projetos
    document.getElementById('projetos').style.display = 'block'; // (Verifique se o ID da sua tela de projetos é esse mesmo)

    // 3. Limpa a variável global
    idProjetoAbertoAtual = null;

    // 4. Salva a tela no navegador (para o passo 4 abaixo)
    localStorage.setItem('telaAtivaSGP', 'tela-projetos');
    localStorage.removeItem('projetoAbertoSGP');
}

// Preenche o formulário do Workspace com os IDs isolados
async function preencherEBloquearFormulario(projeto) {
    document.getElementById('ws-projetoId').value = projeto.id;

    // Copia as opções do select original de empresas para o select do Workspace
    document.getElementById('ws-empresaProjeto').innerHTML = document.getElementById('empresaProjeto').innerHTML;
    if (projeto.empresa) document.getElementById('ws-empresaProjeto').value = projeto.empresa.id;

    document.getElementById('ws-nomeProjeto').value = projeto.nomeProjeto || '';
    document.getElementById('ws-nomePrograma').value = projeto.nomePrograma || '';
    document.getElementById('ws-statusAtual').value = projeto.statusAtual || '';
    document.getElementById('ws-percentualConclusao').value = projeto.percentualConclusao || '';
    document.getElementById('ws-dataPrevInicio').value = projeto.dataPrevInicio || '';
    document.getElementById('ws-dataPrevFim').value = projeto.dataPrevFim || '';
    document.getElementById('ws-dataRealInicio').value = projeto.dataRealInicio || '';
    document.getElementById('ws-dataRealFim').value = projeto.dataRealFim || '';
    document.getElementById('ws-custoProjeto').value = projeto.custoProjeto || '';
    document.getElementById('ws-valorConsultoria').value = projeto.valorConsultoria || '';
    document.getElementById('ws-metodoProjeto').value = projeto.metodoProjeto || '';
    document.getElementById('ws-objetivoProjeto').value = projeto.objetivoProjeto || '';
    document.getElementById('ws-resultadosEsperados').value = projeto.resultadosEsperados || '';
    document.getElementById('ws-resultadosAlcancados').value = projeto.resultadosAlcancados || '';
    document.getElementById('ws-equipeAlocada').value = projeto.equipeAlocada || '';
    document.getElementById('ws-observacoes').value = projeto.observacoes || '';

    const elementos = document.querySelectorAll('#form-ws-projeto input, #form-ws-projeto select, #form-ws-projeto textarea');
    elementos.forEach(el => el.disabled = true);

    document.getElementById('btn-habilitar-edicao').style.display = 'block';
    document.getElementById('ws-acoes-edicao').style.display = 'none';
}

// Gatilho do botão "Editar Dados"
function habilitarEdicaoProjeto() {
    const elementos = document.querySelectorAll('#form-ws-projeto input, #form-ws-projeto select, #form-ws-projeto textarea');
    elementos.forEach(el => el.disabled = false); // Destrava os campos

    document.getElementById('btn-habilitar-edicao').style.display = 'none'; // Esconde o botão de editar
    document.getElementById('ws-acoes-edicao').style.display = 'flex'; // Mostra os botões de Cancelar/Salvar
}

// Gatilho do botão "Cancelar"
function cancelarEdicaoProjeto() {
    // Para cancelar, basta recarregar os dados do banco e travar a tela novamente
    abrirWorkspaceProjeto(document.getElementById('ws-projetoId').value);
}

// Salva as alterações feitas de dentro do Workspace
async function salvarAlteracoesProjeto() {
    const id = document.getElementById('ws-projetoId').value;

    const projetoData = {
        empresa: { id: document.getElementById('ws-empresaProjeto').value },
        nomePrograma: document.getElementById('ws-nomePrograma').value || null,
        nomeProjeto: document.getElementById('ws-nomeProjeto').value,
        statusAtual: document.getElementById('ws-statusAtual').value,
        percentualConclusao: document.getElementById('ws-percentualConclusao').value || null,
        dataPrevInicio: document.getElementById('ws-dataPrevInicio').value || null,
        dataPrevFim: document.getElementById('ws-dataPrevFim').value || null,
        dataRealInicio: document.getElementById('ws-dataRealInicio').value || null,
        dataRealFim: document.getElementById('ws-dataRealFim').value || null,
        custoProjeto: document.getElementById('ws-custoProjeto').value || null,
        valorConsultoria: document.getElementById('ws-valorConsultoria').value || null,
        metodoProjeto: document.getElementById('ws-metodoProjeto').value || null,
        objetivoProjeto: document.getElementById('ws-objetivoProjeto').value || null,
        resultadosEsperados: document.getElementById('ws-resultadosEsperados').value || null,
        resultadosAlcancados: document.getElementById('ws-resultadosAlcancados').value || null,
        equipeAlocada: document.getElementById('ws-equipeAlocada').value || null,
        observacoes: document.getElementById('ws-observacoes').value || null
    };

    try {
        const resposta = await fetchSeguro(`/projetos/${encodeURIComponent(id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(projetoData)
        });

        if (resposta.ok) {
            alert('Projeto atualizado com sucesso!');
            listarProjetos(); // Atualiza a tabela geral por trás dos panos
            abrirWorkspaceProjeto(id); // Recarrega o próprio workspace e trava os campos novamente
        } else {
            alert('Erro ao atualizar projeto. Status: ' + resposta.status);
        }
    } catch (erro) {
        console.error('Erro na atualização:', erro);
    }
}

// 1. Abre o Modal para criar uma NOVA tarefa
async function abrirNovaTarefa() {
    if (!idProjetoAbertoAtual) {
        alert("Nenhum projeto está aberto no momento.");
        return;
    }
    document.getElementById('form-ws-tarefa').reset();
    document.getElementById('ws-tarefaId').value = '';
    document.getElementById('modal-titulo-tarefa').textContent = 'Nova Tarefa';

    // Atualiza o select de dependências com as tarefas atuais deste projeto
    await carregarDependenciasNoModal();

    document.getElementById('modal-tarefa').style.display = 'flex';
}

// 2. Fecha o Modal
function fecharModalTarefa() {
    document.getElementById('modal-tarefa').style.display = 'none';
}

// 3. Busca as tarefas do projeto aberto para preencher o select "Depende de"
async function carregarDependenciasNoModal() {
    const select = document.getElementById('ws-tarefaDependente');
    select.innerHTML = '<option value="">Nenhuma dependência</option>';

    try {
        const resposta = await fetchSeguro(`/tarefas/projeto/${encodeURIComponent(idProjetoAbertoAtual)}`);
        if (!resposta.ok) return;

        const tarefas = await resposta.json();
        const tarefaEditadaId = document.getElementById('ws-tarefaId').value;

        tarefas.forEach(tarefa => {
            // Evita que a tarefa possa depender dela mesma durante uma edição
            if (tarefa.id.toString() !== tarefaEditadaId) {
                const option = document.createElement('option');
                option.value = tarefa.id;
                option.textContent = tarefa.nomeTarefa;
                select.appendChild(option);
            }
        });
    } catch (erro) {
        console.error('Erro ao carregar dependências:', erro);
    }
}

// 4. Salva a Tarefa (Injetando o ID do Projeto Automaticamente)
async function salvarTarefaWorkspace() {
    // Validação básica
    if (!document.getElementById('ws-nomeTarefa').value) {
        alert("O nome da tarefa é obrigatório!");
        return;
    }

    const id = document.getElementById('ws-tarefaId').value;
    const idDependente = document.getElementById('ws-tarefaDependente').value;

    const tarefaData = {
        // O pulo do gato: vinculamos diretamente à variável global do projeto aberto
        projeto: { id: idProjetoAbertoAtual },
        nomeTarefa: document.getElementById('ws-nomeTarefa').value,
        responsavel: document.getElementById('ws-responsavelTarefa').value || null,
        statusTarefa: document.getElementById('ws-statusTarefa').value,
        dataInicio: document.getElementById('ws-dataInicioTarefa').value || null,
        dataFim: document.getElementById('ws-dataFimTarefa').value || null,
        tarefaDependente: idDependente ? { id: idDependente } : null
    };

    const metodo = id ? 'PUT' : 'POST';
    const url = id ? `/tarefas/${encodeURIComponent(id)}` : '/tarefas';

    try {
        const resposta = await fetchSeguro(url, {
            method: metodo,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(tarefaData)
        });

        if (resposta.ok || resposta.status === 201) {
            fecharModalTarefa();
            // Atualiza a tabela de tarefas que está na tela, sem recarregar a página
            carregarTarefasDoWorkspace(idProjetoAbertoAtual);
        } else {
            alert('Erro ao salvar tarefa. Status: ' + resposta.status);
        }
    } catch (erro) {
        console.error('Erro requisição de tarefa:', erro);
    }
}

// 1. Abre o Modal preenchido com os dados da Tarefa selecionada
async function editarTarefaWorkspace(idTarefa) {
    try {
        const resposta = await fetchSeguro(`/tarefas/${encodeURIComponent(idTarefa)}`);
        if (!resposta.ok) throw new Error('Tarefa não encontrada');

        const tarefa = await resposta.json();

        document.getElementById('ws-tarefaId').value = tarefa.id;
        document.getElementById('ws-nomeTarefa').value = tarefa.nomeTarefa || '';
        document.getElementById('ws-responsavelTarefa').value = tarefa.responsavel || '';
        document.getElementById('ws-statusTarefa').value = tarefa.statusTarefa || 'A Fazer';
        document.getElementById('ws-dataInicioTarefa').value = tarefa.dataInicio || '';
        document.getElementById('ws-dataFimTarefa').value = tarefa.dataFim || '';

        // Carrega as dependências ANTES de tentar selecionar o valor
        await carregarDependenciasNoModal();

        if (tarefa.tarefaDependente) {
            document.getElementById('ws-tarefaDependente').value = tarefa.tarefaDependente.id;
        } else {
            document.getElementById('ws-tarefaDependente').value = '';
        }

        document.getElementById('modal-titulo-tarefa').textContent = 'Editar Tarefa';
        document.getElementById('modal-tarefa').style.display = 'flex';

    } catch (erro) {
        console.error('Erro ao buscar tarefa para edição:', erro);
        alert('Não foi possível carregar os dados da tarefa.');
    }
}

// 2. Exclui a Tarefa sem sair do Workspace
async function excluirTarefaWorkspace(idTarefa) {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) return;

    try {
        const resposta = await fetchSeguro(`/tarefas/${encodeURIComponent(idTarefa)}`, { method: 'DELETE' });
        if (resposta.ok || resposta.status === 204) {
            // Atualiza a tabela imediatamente após excluir
            carregarTarefasDoWorkspace(idProjetoAbertoAtual);
        } else {
            alert('Erro ao excluir. Verifique se existem outras tarefas dependendo desta.');
        }
    } catch (erro) {
        console.error('Erro ao excluir tarefa:', erro);
    }
}

// Variável global para guardar a instância do gráfico e evitar duplicações
let graficoGanttAtual = null;

function renderizarGraficoGantt(tarefasDoBanco) {
    const container = document.getElementById('gantt-container');

    // 1. Função robusta para tratar o formato da data vindo do Java
    const formatarDataGantt = (dataOrigem) => {
        if (!dataOrigem) return null;
        // Se o Java enviar a data como Array [2026, 10, 2]
        if (Array.isArray(dataOrigem)) {
            const ano = dataOrigem[0];
            const mes = String(dataOrigem[1]).padStart(2, '0');
            const dia = String(dataOrigem[2]).padStart(2, '0');
            return `${ano}-${mes}-${dia}`;
        }
        // Se o Java enviar como String ISO "2026-10-02T00:00:00"
        return dataOrigem.toString().split('T')[0];
    };

    // 2. Filtra e converte os dados
    const tarefasGantt = tarefasDoBanco
        .filter(t => t.dataInicio && t.dataFim)
        .map(t => {
            let classeCor = 'bar-fazer';
            if (t.statusTarefa === 'Concluída') classeCor = 'bar-concluida';
            else if (t.statusTarefa === 'Em Andamento') classeCor = 'bar-andamento';
            else if (t.statusTarefa === 'Bloqueada') classeCor = 'bar-bloqueada';

            return {
                id: t.id.toString(),
                name: t.nomeTarefa,
                start: formatarDataGantt(t.dataInicio),
                end: formatarDataGantt(t.dataFim),
                progress: t.statusTarefa === 'Concluída' ? 100 : (t.statusTarefa === 'Em Andamento' ? 50 : 0),
                dependencies: t.tarefaDependente ? t.tarefaDependente.id.toString() : '',
                custom_class: classeCor
            };
        });

    if (tarefasGantt.length === 0) {
        container.innerHTML = '<p style="padding: 20px; color: #718096; font-weight: bold;">Nenhuma tarefa com datas definidas para exibir no Gantt.</p>';
        return;
    };

    // 3. Reinicia o contentor garantindo a exisência do SVGt
    container.innerHTML = '<svg id="gantt-svg"></svg>';


    // 4. Inicializa o gráfico apontando para o SVG
    try {
        graficoGanttAtual = new Gantt('#gantt-svg', tarefasGantt, {
            header_height: 50,
            column_width: 30,
            step: 2,
            view_modes: ['Quarter Day', 'Half Day', 'Day', 'Week', 'Month'],
            bar_height: 25,
            bar_corner_radius: 3,
            arrow_curve: 5,
            padding: 18,

            view_mode: 'Day',
            date_format: 'YYYY-MM-DD',
            language: 'en',
            today_button: true,

            custom_popup_html: function(task) {
                return `
                    <div style="padding: 10px; border-radius: 4px; background: #2d3748; color: white;">
                        <b style="font-size: 14px;">${escaparHTML(task.name)}</b><br>
                    </div>
                `;
            },

            // Se o usuário tentar arrastar a data da barra
            on_date_change: function(task, start, end) {
                // Anula a ação redesenhando o gráfico com os dados originais do banco
                carregarTarefasDoWorkspace(idProjetoAbertoAtual);
            },

            // Se o usuário tentar alterar o progresso na barra
            on_progress_change: function(task, progress) {
                // Anula a ação redesenhando o gráfico com os dados originais do banco
                carregarTarefasDoWorkspace(idProjetoAbertoAtual);
            }
        });

        //Faz a rolagem horizontal ir direto para a data da primeira tarefa
        if (tarefasGantt.length > 0) {
            // Ordena as tarefas para encontrar a data mais antiga
            const tarefasOrdenadas = [...tarefasGantt].sort((a, b) => new Date(a.start) - new Date(b.start));
            const dataPrimeiraTarefa = new Date(tarefasOrdenadas[0].start);

            // Rola o gráfico para focar nesse dia específico
            setTimeout(() => {
                graficoGanttAtual.set_scroll_position(dataPrimeiraTarefa);
            }, 100); // Pequeno atraso para garantir que o SVG terminou de desenhar
        };

        // Intercepta o evento de clique/arraste antes que a biblioteca Frappe Gantt o perceba
        document.getElementById('gantt-svg').addEventListener('mousedown', function(evento) {
            evento.stopPropagation();
            evento.preventDefault();
        }, true); // O 'true' ativa a fase de captura, parando a ação na raiz.

        // Intercepta cliques duplos e toques em telas mobile também
        document.getElementById('gantt-svg').addEventListener('touchstart', function(evento) {
            evento.stopPropagation();
        }, { capture: true, passive: false });

        } catch (erro) {
        console.error("Erro interno ao renderizar o Frappe Gantt:", erro);
        container.innerHTML = '<p style="padding: 20px; color: red;">Erro ao desenhar o gráfico. Verifique o console.</p>';
    };
}

function mudarZoomGantt(modo) {
    if (graficoGanttAtual) {
        graficoGanttAtual.change_view_mode(modo);
    }
}

// Função central para cores de status (usada nas Tarefas e nos Projetos)
function obterEstiloBadgeStatus(status) {
    switch (status) {
        case 'Concluída':
        case 'Concluído':
            return 'background-color: #48bb78; color: white; padding: 4px 8px; border-radius: 12px; font-weight: bold; font-size: 12px;';
        case 'Em Andamento':
            return 'background-color: #4299e1; color: white; padding: 4px 8px; border-radius: 12px; font-weight: bold; font-size: 12px;';
        case 'Bloqueada':
        case 'Cancelado':
            return 'background-color: #f56565; color: white; padding: 4px 8px; border-radius: 12px; font-weight: bold; font-size: 12px;';
        case 'Atrasado':
            return 'background-color: #ed8936; color: white; padding: 4px 8px; border-radius: 12px; font-weight: bold; font-size: 12px;'; // Laranja
        default:
            return 'background-color: #a0aec0; color: white; padding: 4px 8px; border-radius: 12px; font-weight: bold; font-size: 12px;'; // Cinza (A Fazer / Planejamento)
    }
}

async function carregarDashboard() {
    try {
        // Busca todos os projetos do banco de dados
        const resposta = await fetchSeguro('/projetos');
        if (!resposta.ok) throw new Error('Erro ao buscar dados do dashboard');

        const projetos = await resposta.json();

        // 1. CÁLCULO DOS KPIs (Matemática com Arrays)
        const totalProjetos = projetos.length;

        const qtdAndamento = projetos.filter(p => p.statusAtual === 'Em Andamento').length;
        const qtdAtrasados = projetos.filter(p => p.statusAtual === 'Atrasado').length;

        const orcamentoTotal = projetos.reduce((acumulador, p) => {
            return acumulador + (p.custoProjeto || 0);
        }, 0);

        // 2. PREENCHIMENTO DOS CARDS NA TELA
        document.getElementById('dash-kpi-total').textContent = totalProjetos;
        document.getElementById('dash-kpi-andamento').textContent = qtdAndamento;
        document.getElementById('dash-kpi-atrasados').textContent = qtdAtrasados;
        document.getElementById('dash-kpi-orcamento').textContent =
            `R$ ${orcamentoTotal.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`;

        // 3. PREENCHIMENTO DA TABELA DE RECENTES (Pega os últimos 5)
        const corpoTabela = document.getElementById('dash-tabela-recentes');
        corpoTabela.innerHTML = '';

        // Inverte o array para os mais novos ficarem no topo e corta os primeiros 5
        const projetosRecentes = [...projetos].reverse().slice(0, 5);

        if (projetosRecentes.length === 0) {
            corpoTabela.innerHTML = '<tr><td colspan="5" style="text-align: center;">Nenhum projeto encontrado.</td></tr>';
            return;
        }

        projetosRecentes.forEach(p => {
            const idSeguro = Number(p.id);
            const pct = Math.min(100, Math.max(0, Number(p.percentualConclusao) || 0));
            const statusSeguro = p.statusAtual || 'Não definido';

            const tr = document.createElement('tr');

            tr.setAttribute('onclick', `abrirWorkspaceProjeto(${idSeguro})`);

            tr.style.cursor = 'pointer';

            tr.classList.add('linha-clicavel-dash');

            tr.innerHTML = `
                <td>${escaparHTML(idSeguro)}</td>
                <td style="font-weight: bold; color: #2b6cb0;">${escaparHTML(p.nomeProjeto)}</td>
                <td>${escaparHTML(p.empresa ? p.empresa.nomeEmpresa : '-')}</td>
                <td><span style="${obterEstiloBadgeStatus(statusSeguro)}">${escaparHTML(statusSeguro)}</span></td>
                <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span style="font-size: 12px; min-width: 30px;">${pct}%</span>
                        <div style="flex: 1; height: 6px; background-color: #e2e8f0; border-radius: 3px;">
                            <div style="width: ${pct}%; height: 100%; background-color: #3182ce; border-radius: 3px;"></div>
                        </div>
                    </div>
                </td>
            `;
            corpoTabela.appendChild(tr);
        });

    } catch (erro) {
        console.error('Erro ao carregar Dashboard:', erro);
    }
}