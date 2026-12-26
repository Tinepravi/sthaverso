let todasObras = [];
let baseLore = [];
let giscusCarregado = false;
let universoExtra = {
    obras_desenvolvimento: [],
    motivacoes: [],
    trilhas_leitura: [],
    radio: { playlist_embed: "", playlist_url: "", faixas: [] }
};

const TRILHAS_LEITURA = [
    {
        tag: "Trilha 01 • Porta de Entrada Recomendada",
        titulo: "O Arco de Aldinizia & a Queda de Juarópolis",
        descricao: "Ideal para quem está chegando agora ao Sthaverso. Acompanha a trajetória de Aldinizia desde a infância até se tornar uma das figuras mais perigosas do universo.",
        passos: [
            {
                etapa: "Passo 1 • O Começo Ideal",
                buscaTitulo: "Paradoxo do 100%",
                tituloFallback: "Paradoxo do 100% — O Reator de Fluxo",
                papel: "Apresenta Aldinizia ainda criança e estabelece os fundamentos científicos e filosóficos do Paradoxo."
            },
            {
                etapa: "Passo 2 • A Ascensão da Vilã",
                buscaTitulo: "Máscara de Aldinizia",
                tituloFallback: "A Máscara de Aldinizia",
                papel: "O livro de apresentação definitiva de Aldinizia e sua transformação como grande antagonista."
            },
            {
                etapa: "Passo 3 • O Clímax em Juarópolis",
                buscaTitulo: "Gatos e a Superlua",
                tituloFallback: "Gatos e a Superlua",
                papel: "Manipulada por Krauss, Aldinizia desencadeia a devastação sobre Juarópolis."
            }
        ]
    },
    {
        tag: "Trilha 02 • Espionagem, Sistema & Conspiração",
        titulo: "Prólogo & Trilogia Sociedade Secreta",
        descricao: "Uma sequência fechada sobre bastidores ocultos, controle de informação e as raízes da organização — com uma porta de entrada própria antes do primeiro volume.",
        passos: [
            {
                etapa: "Porta de Entrada • Prólogo",
                buscaTitulo: "Codificação Secreta",
                tituloFallback: "Codificação Secreta",
                papel: "Funciona como a chave de entrada para entender os códigos e o terreno da Trilogia Sociedade Secreta."
            },
            {
                etapa: "Livro 1 • Trilogia Sociedade Secreta",
                buscaTitulo: "A Entrega",
                tituloFallback: "A Entrega",
                papel: "Primeiro volume oficial da trilogia, dando início à engrenagem da Sociedade Secreta."
            },
            {
                etapa: "Livro 2 • Trilogia Sociedade Secreta",
                buscaTitulo: "Menina do Servidor",
                tituloFallback: "A Menina do Servidor",
                papel: "Segundo volume da trilogia, aprofundando os segredos digitais e humanos do sistema."
            },
            {
                etapa: "Livro 3 • Trilogia Sociedade Secreta",
                buscaTitulo: "A Origem",
                tituloFallback: "A Origem",
                papel: "Encerramento da trilogia revelando a fundação e o verdadeiro custo por trás de tudo."
            }
        ]
    }
];

document.addEventListener("DOMContentLoaded", async () => {
    configurarAbas();
    await carregarDados();
    configurarBusca();
    configurarModal();
});

function carregarGiscusComunidade() {
    if (giscusCarregado) return;
    const container = document.getElementById("giscus-container");
    if (!container) return;

    const script = document.createElement("script");
    script.src = "https://giscus.app" + "/client.js";
    script.setAttribute("data-repo", "Tinepravi/sthaverso");
    script.setAttribute("data-repo-id", "R_kgDOWfLWZw");
    script.setAttribute("data-category", "General");
    script.setAttribute("data-category-id", "DIC_kwDOWfLWZ84DOOvW");
    script.setAttribute("data-mapping", "pathname");
    script.setAttribute("data-strict", "0");
    script.setAttribute("data-reactions-enabled", "1");
    script.setAttribute("data-emit-metadata", "0");
    script.setAttribute("data-input-position", "bottom");
    script.setAttribute("data-theme", "purple_dark");
    script.setAttribute("data-lang", "pt");
    script.setAttribute("crossorigin", "anonymous");
    script.async = true;

    container.appendChild(script);
    giscusCarregado = true;
}

function configurarAbas() {
    const botoes = document.querySelectorAll(".aba-btn");
    const paineis = document.querySelectorAll(".painel-aba");
    const blocoBusca = document.getElementById("bloco-busca-hero");

    botoes.forEach(btn => {
        btn.addEventListener("click", () => {
            botoes.forEach(b => b.classList.remove("ativo"));
            paineis.forEach(p => p.classList.add("oculto"));

            btn.classList.add("ativo");
            const alvoId = btn.dataset.aba;
            const painelAlvo = document.getElementById(alvoId);
            if (painelAlvo) {
                painelAlvo.classList.remove("oculto");
            }

            if (alvoId === "aba-comunidade") {
                carregarGiscusComunidade();
            }

            if (blocoBusca) {
                if (alvoId === "aba-catalogo") {
                    blocoBusca.classList.remove("oculto");
                } else {
                    blocoBusca.classList.add("oculto");
                }
            }
        });
    });
}

async function carregarDados() {
    try {
        const [resObras, resLore, resExtra] = await Promise.all([
            fetch("dados/obras.json"),
            fetch("dados/lore_sthaverso.json"),
            fetch("dados/universo_extra.json").catch(() => null)
        ]);

        todasObras = await resObras.json();
        baseLore = await resLore.json();

        if (resExtra && resExtra.ok) {
            universoExtra = await resExtra.json();
        }

        gerarFiltrosSaga();
        renderizarObras(todasObras);
        renderizarGuiaLeitura();
        renderizarDesenvolvimento(universoExtra.obras_desenvolvimento || []);
        renderizarMotivacoes(universoExtra.motivacoes || []);
        renderizarRadio(universoExtra.radio || {});
    } catch (erro) {
        console.error("Erro ao carregar os JSONs:", erro);
        document.getElementById("vitrine-obras").innerHTML =
            "<p>Execute o script Python ou rode via servidor local para visualizar o catálogo.</p>";
    }
}

function normalizarTextoBusca(str) {
    return (str || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function normalizarEmbedYoutube(url) {
    if (!url) return "";
    const baseEmbed = "https://youtube.com" + "/embed/";
    let limpo = url.trim();

    limpo = limpo.replace(/^https?:\/\/(www\.)?youtube\.com(?!\/)/i, baseEmbed);

    if (limpo.includes("/embed/")) return limpo;

    try {
        const u = new URL(limpo);
        const listId = u.searchParams.get("list");
        const videoId = u.searchParams.get("v");

        if (u.hostname.includes("youtu.be")) {
            const idCurto = u.pathname.replace(/^\/+/, "").split("/")[0];
            if (idCurto) {
                return listId
                    ? baseEmbed + idCurto + "?list=" + listId
                    : baseEmbed + idCurto;
            }
        }

        if (videoId) {
            return listId
                ? baseEmbed + videoId + "?list=" + listId
                : baseEmbed + videoId;
        }

        if (listId) {
            return baseEmbed + "videoseries?list=" + listId;
        }

        if (u.pathname.startsWith("/shorts/")) {
            const shortId = u.pathname.split("/")[2];
            if (shortId) return baseEmbed + shortId;
        }
    } catch {
        return limpo;
    }

    return limpo;
}

function gerarSlugObra(titulo) {
    return normalizarTextoBusca(titulo)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "obra-sthaverso";
}

function obterCurtidasLocais() {
    try {
        return JSON.parse(localStorage.getItem("sthaverso_curtidas") || "{}");
    } catch {
        return {};
    }
}

function salvarCurtidaLocal(slug, curtido) {
    try {
        const mapa = obterCurtidasLocais();
        if (curtido) {
            mapa[slug] = true;
        } else {
            delete mapa[slug];
        }
        localStorage.setItem("sthaverso_curtidas", JSON.stringify(mapa));
    } catch {
        // Ignora caso localStorage esteja bloqueado
    }
}

function configurarBotaoCurtir(btn, tituloObra) {
    const slug = gerarSlugObra(tituloObra);
    const namespace = "sthaverso-tiago-pinheiro";
    const baseUrl = "https://abacus." + "jasoncameron.dev";
    const iconeEl = btn.querySelector(".coracao-icone");
    const contadorEl = btn.querySelector(".curtidas-contagem");
    const curtidasLocais = obterCurtidasLocais();
    let jaCurtiu = Boolean(curtidasLocais[slug]);

    const atualizarVisual = (curtido, total) => {
        btn.classList.toggle("curtido", curtido);
        iconeEl.textContent = curtido ? "♥" : "♡";
        btn.setAttribute("aria-pressed", curtido ? "true" : "false");
        if (typeof total === "number" && !Number.isNaN(total)) {
            contadorEl.textContent = Math.max(0, total);
        }
    };

    atualizarVisual(jaCurtiu, jaCurtiu ? 1 : 0);

    fetch(`${baseUrl}/get/${namespace}/${slug}`)
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
            if (data && typeof data.value === "number") {
                atualizarVisual(jaCurtiu, data.value);
            }
        })
        .catch(() => {});

    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const atual = parseInt(contadorEl.textContent || "0", 10) || 0;

        if (!jaCurtiu) {
            jaCurtiu = true;
            salvarCurtidaLocal(slug, true);
            atualizarVisual(true, atual + 1);

            fetch(`${baseUrl}/hit/${namespace}/${slug}`)
                .then(r => (r.ok ? r.json() : null))
                .then(data => {
                    if (data && typeof data.value === "number") {
                        atualizarVisual(true, data.value);
                    }
                })
                .catch(() => {});
        } else {
            jaCurtiu = false;
            salvarCurtidaLocal(slug, false);
            atualizarVisual(false, Math.max(0, atual - 1));

            fetch(`${baseUrl}/update/${namespace}/${slug}?amount=-1`)
                .then(r => (r.ok ? r.json() : null))
                .then(data => {
                    if (data && typeof data.value === "number") {
                        atualizarVisual(false, data.value);
                    }
                })
                .catch(() => {});
        }
    });
}

function encontrarObraPorTitulo(termo) {
    const alvo = normalizarTextoBusca(termo);
    const pool = [...todasObras, ...(universoExtra.obras_desenvolvimento || [])];
    return pool.find(o => normalizarTextoBusca(o.titulo).includes(alvo)) || null;
}

function renderizarGuiaLeitura() {
    const container = document.getElementById("container-trilhas-leitura");
    if (!container) return;
    container.innerHTML = "";

    const listaTrilhas = (universoExtra.trilhas_leitura && universoExtra.trilhas_leitura.length > 0)
        ? universoExtra.trilhas_leitura
        : TRILHAS_LEITURA;

    listaTrilhas.forEach(trilha => {
        const bloco = document.createElement("section");
        bloco.className = "bloco-trilha";
        if (trilha.corDestaque) {
            bloco.style.borderColor = trilha.corDestaque;
        }

        const header = document.createElement("div");
        header.className = "trilha-header";
        header.innerHTML = `
            <span class="trilha-tag">${trilha.tag}</span>
            <h3>${trilha.titulo}</h3>
            <p>${trilha.descricao}</p>
        `;
        bloco.appendChild(header);

        const gridPassos = document.createElement("div");
        gridPassos.className = "trilha-passos";

        trilha.passos.forEach(passo => {
            const obraReal = encontrarObraPorTitulo(passo.buscaTitulo);
            const tituloExibir = obraReal ? obraReal.titulo : passo.tituloFallback;
            const capaExibir = (obraReal && obraReal.capa_url)
                ? obraReal.capa_url
                : (passo.capaFallback || "capas/padrao.jpg");

            const card = document.createElement("article");
            card.className = "card-passo";

            const btnVenda = obraReal && obraReal.link_venda
                ? `<a href="${obraReal.link_venda}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-comprar">Adquirir no Clube de Autores</a>`
                : "";

            const btnDetalhes = obraReal
                ? `<button type="button" class="btn-acao btn-detalhes">Ver Sinopse Completa</button>`
                : "";

            card.innerHTML = `
                <div class="passo-topo">
                    <img src="${capaExibir}" alt="Capa de ${tituloExibir}" class="passo-capa">
                    <div class="passo-meta">
                        <span class="passo-badge">${passo.etapa}</span>
                        <h4 class="passo-titulo">${tituloExibir}</h4>
                    </div>
                </div>
                <p class="passo-papel">${passo.papel}</p>
                <div class="card-acoes">
                    ${btnDetalhes}
                    ${btnVenda}
                </div>
            `;

            if (obraReal) {
                card.querySelector(".passo-capa").addEventListener("click", () => abrirDetalhesObra(obraReal));
                card.querySelector(".passo-titulo").addEventListener("click", () => abrirDetalhesObra(obraReal));
                const btnDet = card.querySelector(".btn-detalhes");
                if (btnDet) btnDet.addEventListener("click", () => abrirDetalhesObra(obraReal));
            }

            gridPassos.appendChild(card);
        });

        bloco.appendChild(gridPassos);
        container.appendChild(bloco);
    });
}

function gerarFiltrosSaga() {
    const container = document.getElementById("filtros-sagas");
    container.innerHTML = "";
    const sagas = [...new Set(todasObras.map(o => o.saga).filter(Boolean))];

    sagas.forEach(saga => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "filtro-btn";
        btn.textContent = saga;
        btn.dataset.saga = saga;
        container.appendChild(btn);
    });

    document.querySelectorAll(".filtro-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll(".filtro-btn").forEach(b => b.classList.remove("ativo"));
            e.target.classList.add("ativo");
            const sagaSelecionada = e.target.dataset.saga;

            if (sagaSelecionada === "todas") {
                renderizarObras(todasObras);
            } else {
                renderizarObras(todasObras.filter(o => o.saga === sagaSelecionada));
            }
        });
    });
}

function renderizarObras(lista) {
    const vitrine = document.getElementById("vitrine-obras");
    vitrine.innerHTML = "";

    const btnTodas = document.querySelector('.filtro-btn[data-saga="todas"]');
    if (btnTodas) {
        btnTodas.textContent = `Todas as Obras (${todasObras.length})`;
    }

    let contadorEl = document.getElementById("contador-vitrine");
    if (!contadorEl) {
        contadorEl = document.createElement("p");
        contadorEl.id = "contador-vitrine";
        contadorEl.style.cssText = "text-align: center; color: #9ca3af; font-size: 0.9rem; margin: -12px 0 22px;";
        vitrine.parentNode.insertBefore(contadorEl, vitrine);
    }
    const devCount = (universoExtra.obras_desenvolvimento || []).length;
    contadorEl.textContent = `Exibindo ${lista.length} de ${todasObras.length} obras publicadas` + (devCount ? ` • ${devCount} em desenvolvimento` : "");

    lista.forEach(obra => {
        const card = document.createElement("article");
        card.className = "card-obra";

        const btnVenda = obra.link_venda
            ? `<a href="${obra.link_venda}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-comprar">Ler / Adquirir no Clube de Autores</a>`
            : "";

        const btnYoutube = obra.link_youtube
            ? `<a href="${obra.link_youtube}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-youtube">Ver Trailer / Capa no YouTube</a>`
            : "";

        const btnMusica = obra.link_musica
            ? `<a href="${obra.link_musica}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-musica">Ouvir Música Temática</a>`
            : "";

        card.innerHTML = `
            <div class="capa-wrapper">
                <img src="${obra.capa_url || 'capas/padrao.jpg'}" alt="Capa de ${obra.titulo}" class="card-capa" style="cursor: pointer;">
                <button type="button" class="btn-curtir-capa" title="Curtir esta obra / capa" aria-label="Curtir ${obra.titulo}">
                    <span class="coracao-icone">♡</span>
                    <span class="curtidas-contagem">0</span>
                </button>
            </div>
            <div class="card-corpo">
                <span class="card-saga">${obra.saga || obra.genero || 'Sthaverso'}</span>
                <h2 class="card-titulo" style="cursor: pointer;">${obra.titulo}</h2>
                <p class="card-sinopse">${obra.sinopse || 'Clique para ver os detalhes da obra.'}</p>
                <div class="card-acoes">
                    <button type="button" class="btn-acao btn-detalhes">Ver Sinopse e Detalhes</button>
                    ${btnVenda}
                    ${btnMusica}
                    ${btnYoutube}
                </div>
            </div>
        `;

        configurarBotaoCurtir(card.querySelector(".btn-curtir-capa"), obra.titulo);
        card.querySelector(".card-capa").addEventListener("click", () => abrirDetalhesObra(obra));
        card.querySelector(".card-titulo").addEventListener("click", () => abrirDetalhesObra(obra));
        card.querySelector(".btn-detalhes").addEventListener("click", () => abrirDetalhesObra(obra));

        vitrine.appendChild(card);
    });
}

function renderizarDesenvolvimento(lista) {
    const container = document.getElementById("vitrine-desenvolvimento");
    if (!container) return;
    container.innerHTML = "";

    if (!lista.length) {
        container.innerHTML = `<div class="aviso-radio" style="grid-column: 1 / -1;"><p>Novos projetos em desenvolvimento serão revelados em breve.</p></div>`;
        return;
    }

    lista.forEach(obra => {
        const card = document.createElement("article");
        card.className = "card-obra";

        const btnMusica = obra.link_musica
            ? `<a href="${obra.link_musica}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-musica">Ouvir Prévia Musical</a>`
            : "";

        card.innerHTML = `
            <div class="capa-wrapper">
                <img src="${obra.capa_url || 'capas/padrao.jpg'}" alt="Capa de ${obra.titulo}" class="card-capa" style="cursor: pointer;">
                <button type="button" class="btn-curtir-capa" title="Curtir esta obra em desenvolvimento" aria-label="Curtir ${obra.titulo}">
                    <span class="coracao-icone">♡</span>
                    <span class="curtidas-contagem">0</span>
                </button>
            </div>
            <div class="card-corpo">
                <span class="badge-status">${obra.status || 'Em Desenvolvimento'}</span>
                <span class="card-saga">${obra.saga || 'Sthaverso'}</span>
                <h2 class="card-titulo" style="cursor: pointer;">${obra.titulo}</h2>
                <p class="card-sinopse">${obra.sinopse || 'Obra em fase de escrita no Sthaverso.'}</p>
                <div class="card-acoes">
                    <button type="button" class="btn-acao btn-detalhes">Ver Premissa &amp; Bastidores</button>
                    ${btnMusica}
                </div>
            </div>
        `;

        configurarBotaoCurtir(card.querySelector(".btn-curtir-capa"), obra.titulo);
        card.querySelector(".card-capa").addEventListener("click", () => abrirDetalhesObra(obra));
        card.querySelector(".card-titulo").addEventListener("click", () => abrirDetalhesObra(obra));
        card.querySelector(".btn-detalhes").addEventListener("click", () => abrirDetalhesObra(obra));

        container.appendChild(card);
    });
}

function renderizarMotivacoes(lista) {
    const container = document.getElementById("lista-motivacoes");
    if (!container) return;
    container.innerHTML = "";

    if (!lista.length) {
        container.innerHTML = `
            <div class="aviso-radio" style="grid-column: 1 / -1;">
                <p>Os bastidores individuais de cada livro podem ser adicionados a qualquer momento pela opção <strong>[2]</strong> do painel <code>atualizar_site.py</code>.</p>
            </div>
        `;
        return;
    }

    lista.forEach(item => {
        const card = document.createElement("article");
        card.className = "card-motivacao";
        card.innerHTML = `
            <span class="card-saga">${item.saga || 'Sthaverso'}</span>
            <h4>${item.titulo}</h4>
            <p>${item.motivacao}</p>
        `;
        container.appendChild(card);
    });
}

function renderizarRadio(radio) {
    const boxPlayer = document.getElementById("box-player-youtube");
    const iframe = document.getElementById("iframe-youtube");
    const aviso = document.getElementById("aviso-player-pendente");
    const gridFaixas = document.getElementById("lista-faixas-radio");

    const tocarNoPlayer = (urlYoutube) => {
        const embed = normalizarEmbedYoutube(urlYoutube);
        if (!embed || !boxPlayer || !iframe) return false;
        iframe.src = embed;
        boxPlayer.classList.remove("oculto");
        if (aviso) aviso.classList.add("oculto");
        return true;
    };

    if (radio.playlist_embed || radio.playlist_url) {
        tocarNoPlayer(radio.playlist_embed || radio.playlist_url);
    }

    if (!gridFaixas) return;
    gridFaixas.innerHTML = "";

    const faixas = radio.faixas || [];
    faixas.forEach((faixa, idx) => {
        const card = document.createElement("article");
        card.className = "card-faixa";

        const link = (faixa.link || "").trim();
        const ehYoutube = /youtu(\.be|be\.com)/i.test(link);

        let acoesHtml = "";
        if (link && ehYoutube) {
            acoesHtml = `
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button type="button" class="btn-acao btn-musica btn-tocar-faixa" style="flex: 1; cursor: pointer;">▶ Tocar no Player</button>
                    <a href="${link}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-youtube" title="Abrir no YouTube">↗ YouTube</a>
                </div>
            `;
        } else if (link) {
            acoesHtml = `<a href="${link}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-musica">Ouvir Faixa</a>`;
        }

        card.innerHTML = `
            <div>
                <span class="faixa-numero">Faixa ${String(idx + 1).padStart(2, "0")}</span>
                <h3 class="faixa-titulo">${faixa.titulo}</h3>
                <p class="faixa-tema">${faixa.tema || ''}</p>
                <p class="faixa-origem">${faixa.obra || 'Matriz Sonora Sthaverso'}</p>
            </div>
            ${acoesHtml}
        `;

        const btnTocar = card.querySelector(".btn-tocar-faixa");
        if (btnTocar) {
            btnTocar.addEventListener("click", () => {
                if (tocarNoPlayer(link)) {
                    boxPlayer.scrollIntoView({ behavior: "smooth", block: "center" });
                }
            });
        }

        gridFaixas.appendChild(card);
    });
}

function abrirDetalhesObra(obra) {
    const modal = document.getElementById("modal-obra");
    document.getElementById("modal-capa").src = obra.capa_url || "capas/padrao.jpg";
    document.getElementById("modal-saga").textContent = `${obra.saga || 'Sthaverso'} ${obra.genero ? '• ' + obra.genero : ''}`;
    document.getElementById("modal-titulo").textContent = obra.titulo;

    const statsEl = document.getElementById("modal-stats");
    statsEl.textContent = obra.estatisticas ? `Escopo catalogado: ${obra.estatisticas}` : "";
    statsEl.style.display = obra.estatisticas ? "block" : "none";

    document.getElementById("modal-sinopse").textContent = obra.sinopse || "Sinopse em breve.";

    const boxMotivacao = document.getElementById("modal-motivacao");
    if (boxMotivacao) {
        if (obra.motivacao && obra.motivacao.trim()) {
            boxMotivacao.innerHTML = `<strong style="color: #06b6d4;">Ideia &amp; Motivação da Obra:</strong><br>${obra.motivacao}`;
            boxMotivacao.classList.remove("oculto");
        } else {
            boxMotivacao.classList.add("oculto");
        }
    }

    const entidadesObra = baseLore
        .filter(item => item.obras && item.obras.includes(obra.titulo))
        .map(item => item.nome)
        .slice(0, 15);

    const boxPersonagens = document.getElementById("modal-personagens");
    if (entidadesObra.length > 0) {
        boxPersonagens.innerHTML = `<strong style="color: #c084fc;">Elementos e Personagens desta obra:</strong><br>${entidadesObra.join(", ")}`;
        boxPersonagens.style.display = "block";
    } else {
        boxPersonagens.style.display = "none";
    }

    const boxAcoes = document.getElementById("modal-acoes");
    let botoesHtml = "";
    if (obra.link_venda) {
        botoesHtml += `<a href="${obra.link_venda}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-comprar">Ler / Adquirir no Clube de Autores</a>`;
    }
    if (obra.link_musica) {
        botoesHtml += `<a href="${obra.link_musica}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-musica">Ouvir Música Temática</a>`;
    }
    if (obra.link_youtube) {
        botoesHtml += `<a href="${obra.link_youtube}" target="_blank" rel="noopener noreferrer" class="btn-acao btn-youtube">Ver Trailer / Capa no YouTube</a>`;
    }
    boxAcoes.innerHTML = botoesHtml;

    modal.classList.remove("oculto");
}

function configurarModal() {
    const modal = document.getElementById("modal-obra");
    const btnFechar = document.getElementById("fechar-modal");

    btnFechar.addEventListener("click", () => modal.classList.add("oculto"));
    modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("oculto");
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") modal.classList.add("oculto");
    });
}

function configurarBusca() {
    const input = document.getElementById("campo-busca");
    const btn = document.getElementById("btn-buscar");

    const executarBusca = () => {
        const termoBruto = input.value.toLowerCase().trim();
        const boxResultado = document.getElementById("resultado-lore");

        if (!termoBruto) {
            boxResultado.classList.add("oculto");
            return;
        }

        const palavrasIgnoradas = ["quais", "qual", "obras", "obra", "livros", "livro", "tem", "aparece", "sobre", "quem", "é", "o", "a", "os", "as", "de", "do", "da", "em", "no", "na", "?"];
        const termosLimpos = termoBruto
            .replace(/[?.,!]/g, "")
            .split(" ")
            .filter(p => !palavrasIgnoradas.includes(p))
            .join(" ");

        const buscaFinal = termosLimpos || termoBruto;

        const encontrados = baseLore.filter(item =>
            item.nome.toLowerCase().includes(buscaFinal) ||
            (item.descricao && item.descricao.toLowerCase().includes(buscaFinal))
        );

        boxResultado.classList.remove("oculto");

        if (encontrados.length === 0) {
            boxResultado.innerHTML = `<p>Nenhum registro público encontrado para <strong>"${buscaFinal}"</strong> no arquivo do Sthaverso.</p>`;
            return;
        }

        boxResultado.innerHTML = encontrados.map(item => `
            <div style="margin-bottom: 12px;">
                <strong>${item.nome}</strong> <span style="color: #06b6d4; font-size: 0.85rem;">(${item.tipo})</span>
                <p style="font-size: 0.9rem; color: #d1d5db; margin: 4px 0;">${item.descricao}</p>
                <p style="font-size: 0.85rem; color: #c084fc;"><strong>Obras:</strong> ${item.obras.join(", ")}</p>
            </div>
        `).join("<hr style='border-color: rgba(255,255,255,0.1); margin: 10px 0;'>");
    };

    btn.addEventListener("click", executarBusca);
    input.addEventListener("keypress", (e) => {
        if (e.key === "Enter") executarBusca();
    });
}
